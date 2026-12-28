// A small pretend bucket that checks every signature by itself, so a permit that's too loose fails the tests.
import crypto from "node:crypto";
import http from "node:http";

export async function bucket(key = "testkey", secret = "testsecret123", port = 0) {
  const files = new Map(), log = []; let broken = false;
  const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase()), hmac = (k, s) => crypto.createHmac("sha256", k).update(s).digest();
  function signed(req, url) {
    const q = url.searchParams, [id, day, region, service] = (q.get("X-Amz-Credential") || "").split("/"), date = q.get("X-Amz-Date") || "", names = (q.get("X-Amz-SignedHeaders") || "").split(";");
    if (id !== key || !names.includes("host")) return false;
    const at = Date.parse(date.replace(/^(....)(..)(..)T(..)(..)(..)Z$/, "$1-$2-$3T$4:$5:$6Z")); if (!(Date.now() < at + Number(q.get("X-Amz-Expires")) * 1000)) return false;
    const query = [...q].filter(([k]) => k !== "X-Amz-Signature").map(([k, v]) => `${enc(k)}=${enc(v)}`).sort().join("&");
    const text = [req.method, url.pathname, query, ...names.map(n => `${n}:${String(req.headers[n] ?? "").trim()}`), "", names.join(";"), "UNSIGNED-PAYLOAD"].join("\n");
    const k = [region, service, "aws4_request"].reduce((a, b) => hmac(a, b), hmac("AWS4" + secret, day));
    return hmac(k, ["AWS4-HMAC-SHA256", date, `${day}/${region}/${service}/aws4_request`, crypto.createHash("sha256").update(text).digest("hex")].join("\n")).toString("hex") === q.get("X-Amz-Signature");
  }
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://x"), name = decodeURIComponent(url.pathname).replace("/uploads/", ""), end = (status, body = "", h = {}) => { res.writeHead(status, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "*", "Access-Control-Allow-Headers": "*", ...h }); res.end(req.method === "HEAD" ? undefined : body); };
    const parts = []; for await (const c of req) parts.push(c); const body = Buffer.concat(parts);
    if (req.method === "OPTIONS") return end(200);
    log.push(req.method + " " + name);
    if (broken) return end(503); if (!signed(req, url)) return end(403, "<Code>SignatureDoesNotMatch</Code>");
    if (req.method === "PUT") { const from = req.headers["x-amz-copy-source"]; if (from) { const f = files.get(from.replace("/uploads/", "")); if (!f) return end(404); files.set(name, f); return end(200, "<CopyObjectResult/>"); } files.set(name, body); return end(200); }
    if (req.method === "DELETE") { files.delete(name); return end(204); }
    const f = files.get(name); if (!f) return end(404);
    const h = { ETag: `"${crypto.createHash("md5").update(f).digest("hex")}"`, "Content-Type": "video/mp4", "Accept-Ranges": "bytes" }, r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    if (r) { const a = +r[1], b = Math.min(f.length - 1, r[2] ? +r[2] : f.length - 1); return end(206, f.subarray(a, b + 1), { ...h, "Content-Range": `bytes ${a}-${b}/${f.length}`, "Content-Length": b - a + 1 }); }
    end(200, f, { ...h, "Content-Length": f.length });
  });
  await new Promise(ok => server.listen(port, "127.0.0.1", ok));
  return { files, log, env: { UPLOADS_ENDPOINT: `http://127.0.0.1:${server.address().port}`, UPLOADS_KEY: key, UPLOADS_SECRET: secret }, fail: on => { broken = on; }, stop: () => { server.closeAllConnections(); server.close(); } };
}

// A pretend GitHub with real commits, trees and blobs, plus the "live site" that serves what was committed.
export async function github(start) {
  const things = new Map(), sha = b => crypto.createHash("sha1").update(b).digest("hex"), blob = b => { const s = sha(Buffer.concat([Buffer.from(`blob ${b.length}\0`), b])); things.set(s, b); return s; }, tree = o => { const s = sha(JSON.stringify(o)); things.set(s, o); return s; };
  // One flat list of paths is enough here
  let files = Object.fromEntries(Object.entries(start).map(([k, b]) => [k, blob(b)])), head = tree({ files, n: 0 }), fail = null, race = 0, deployed = true, live = { ...files }; const commits = [];
  const server = http.createServer(async (req, res) => {
    const parts = []; for await (const c of req) parts.push(c); const raw = Buffer.concat(parts).toString(), d = raw ? JSON.parse(raw) : {}, end = (s, o) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(req.method === "HEAD" ? undefined : JSON.stringify(o)); };
    if (req.url.startsWith("/clips/")) return end(live["public" + decodeURIComponent(req.url)] ? 200 : 404, {});
    if (req.headers.authorization !== "Bearer test-token") return end(401, {}); if (fail) return end(fail, {});
    const at = req.url.replace("/repos/Dark-Knight499/Hacker-s-Club/git/", ""), id = at.split("/").at(-1);
    if (at === "ref/heads/main") return end(200, { object: { sha: head } });
    if (req.method === "GET" && at.startsWith("commits/")) return end(200, { tree: { sha: id } });
    if (req.method === "GET" && at.startsWith("trees/")) {
      const [root, step] = id.split("."), f = things.get(root).files;
      if (!step) return end(200, { tree: [{ path: "public", type: "tree", sha: root + ".public" }] });
      if (step === "public") return end(200, { tree: [{ path: "clips", type: "tree", sha: root + ".clips" }] });
      return end(200, { tree: Object.entries(f).map(([k, s]) => ({ path: k.replace("public/clips/", ""), type: "blob", sha: s })) });
    }
    if (at === "blobs") return end(201, { sha: blob(Buffer.from(d.content, "base64")) });
    if (at === "trees") { const f = { ...things.get(d.base_tree).files }; for (const t of d.tree) if (t.sha === null) delete f[t.path]; else f[t.path] = t.sha; return end(201, { sha: tree({ files: f }) }); }
    if (at === "commits") { const s = tree({ files: things.get(d.tree).files, message: d.message, parent: d.parents[0], n: commits.length + Math.random() }); return end(201, { sha: s }); }
    if (req.method === "PATCH") { if (race-- > 0) head = tree({ files: { ...things.get(head).files, ["public/clips/pushed" + race + " - x - 1.mp4"]: blob(Buffer.from("x" + race)) }, n: Math.random() }); const c = things.get(d.sha); if (d.force || c.parent !== head) return end(422, {}); head = d.sha; files = c.files; commits.push(c); if (deployed) live = { ...files }; return end(200, {}); }
    end(404, {});
  });
  await new Promise(ok => server.listen(0, "127.0.0.1", ok)); const url = `http://127.0.0.1:${server.address().port}`;
  return { commits, now: () => things.get(head).files, bytes: s => things.get(s), env: { GITHUB_API: url, SITE_URL: url, GITHUB_TOKEN: "test-token" }, fail: s => { fail = s; }, race: n => { race = n; }, deploys: on => { deployed = on; if (on) live = { ...files }; }, stop: () => { server.closeAllConnections(); server.close(); } };
}
