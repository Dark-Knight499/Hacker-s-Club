// The whole upload system with a pretend bucket and a pretend GitHub: the normal way, then everything that can go wrong.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { start } from "./server.mjs";
import { bucket, github } from "./bucket.mjs";

const B = await bucket(), DIR = "public/clips/", mine = fs.readdirSync(DIR).filter(f => /^(Avengers Endgame|Yeh)/.test(f)), /* the videos that are in git */ had = (await import("../lib/clips.mjs")).readClips().clips.length, G = await github(Object.fromEntries(mine.map(f => [DIR + f, fs.readFileSync(DIR + f)])));
const env = { ...B.env, ...G.env, ADMIN_PASSWORD: "a-test-password" }, s = await start(env);
Object.assign(process.env, env, { DATABASE_URL: s.link });
const U = await import("../lib/uploads.mjs"), { writeName, readName } = await import("../lib/clips.mjs"), { cleanerReady } = await import("../lib/video.mjs"), { query } = await import("../lib/db.mjs");
const good = fs.readFileSync(DIR + mine.find(f => /Yeh.*mp4$/.test(f))), long = fs.readFileSync(DIR + mine.find(f => /Aveng.*mp4$/.test(f)));
// The same video with a different last few bytes, so it isn't a copy: a "free" box at the end is allowed in every MP4.
let n = 0; const another = (b = good) => { const x = Buffer.alloc(16); x.writeUInt32BE(16); x.write("free", 4); x.writeUInt32BE(++n, 8); return Buffer.concat([b, x]); };
const row = async id => (await query("select * from uploads where id = $1", [id]))[0];
const jar = () => crypto.randomBytes(16).toString("hex"); let ip = 0;
const say = async (at, body, { who = jar(), from = "10.0.0." + ++ip, more = {} } = {}) => { const r = await fetch(s.url + at, { method: "POST", headers: { "Content-Type": "application/json", Cookie: "sender=" + who, "x-real-ip": from, ...more }, body: JSON.stringify(body) }); return { status: r.status, cookie: r.headers.get("set-cookie"), ...(await r.json()) }; };
const ask = (d, o) => say("/api/upload", { film: "Wake Up Sid", scene: "Rain", moment: 3, from: 0, size: good.length, ...d }, o);
const carry = (url, body, type = "video/mp4") => fetch(url, { method: "PUT", headers: { "Content-Type": type }, body }).then(r => r.status);
const whole = async (d = {}, body = another(), who = jar()) => { const p = await ask({ size: body.length, ...d }, { who }); assert(p.ok, JSON.stringify(p)); assert.equal(await carry(p.url, body), 200); const r = await say("/api/upload/done", { id: p.id }, { who }); return { ...r, id: p.id, url: p.url, who }; };
const stored = id => [...B.files.keys()].filter(k => k.includes(id)), wipe = () => query("delete from uploads");
const rename = t => ({ film: t, scene: "The moment", by: "", moment: 3, start: "" });
try {
  // Off is off
  assert.deepEqual(await (await fetch(s.url + "/api/upload")).json(), { open: false }); assert.equal((await ask({})).error, "closed"); await U.turn(true);
  assert.deepEqual(await (await fetch(s.url + "/api/upload")).json(), { open: true }); console.log("Switch: off until you turn it on");

  // The normal way: send, approve, publish, live, private copies gone
  const a = await whole({ film: "wake up sid", scene: "rain", by: "Asha" }); assert(a.ok); assert.equal((await row(a.id)).state, "waiting"); assert.deepEqual(stored(a.id), [`waiting/${a.id}.mp4`]);
  assert(!(await (await fetch(s.url + "/admin/scenes", { redirect: "manual" })).text()).includes("waiting/"), "the public can't see what's waiting");
  if (!cleanerReady()) { console.log("Skipped the rest: ffmpeg isn't installed here. Run npm install."); throw null; }
  const b = await whole({ film: "Lakshya", scene: "The climb", moment: 37.9 }, another(long));
  await U.approve(a.id, { film: "Wake Up Sid", scene: "Rain on the balcony", by: "Asha", moment: "3", start: "" }); await U.approve(b.id, { film: "Lakshya", scene: "The climb", by: "", moment: "37.9", start: "" });
  let r = await row(a.id); assert.equal(r.state, "approved", r.note); assert.equal(r.name, "Wake Up Sid - Rain on the balcony - 3 - Asha"); r = await row(b.id); assert.equal(r.name, "Lakshya - The climb - 15"); assert(r.clean_size < 2.5e6);
  assert.equal(await U.publish(), "sent"); assert.equal(G.commits.length, 1, "two scenes, one commit"); assert(G.now()["public/clips/Lakshya - The climb - 15.jpg"]); assert(G.now()[DIR + mine[0]], "nothing else is touched");
  await U.sweep(); assert.equal((await row(a.id)).state, "live"); assert.deepEqual(stored(a.id), []); console.log("Send, approve, publish in one commit, clean up: works");

  // What was committed passes the check that runs before every deployment
  const site = fs.mkdtempSync(path.join(os.tmpdir(), "site-")), build = () => { fs.rmSync(path.join(site, "public"), { recursive: true, force: true }); fs.mkdirSync(path.join(site, DIR), { recursive: true }); fs.cpSync("content", path.join(site, "content"), { recursive: true }); for (const [k, v] of Object.entries(G.now())) if (!k.includes("pushed")) fs.writeFileSync(path.join(site, k), G.bytes(v)); const c = spawnSync(process.execPath, [path.resolve("scripts/check.mjs")], { cwd: site, encoding: "utf8" }); assert.equal(c.status, 0, c.stderr); return c.stdout; };
  assert(build().includes(`${had + 2} clips`)); await U.takeDown(b.id); assert(build().includes(`${had + 1} clips`)); assert.equal((await row(b.id)).state, "removed"); console.log("The site still builds after publishing and after taking down");

  // Permits
  await wipe(); const p = await ask({}), who = jar();
  assert.equal(await carry(p.url, Buffer.concat([good, good])), 403, "a bigger file"); assert.equal(await carry(p.url, good, "text/html"), 403, "another type"); assert.equal(await carry(p.url.replace(p.id, crypto.randomUUID()), good), 403, "another name"); assert.equal((await fetch(p.url)).status, 403, "a permit can't read");
  assert.equal((await say("/api/upload/done", { id: p.id })).error, "gone", "someone else's permit"); assert.equal((await say("/api/upload/done", { id: "../../x" })).error, "gone"); assert.equal((await say("/api/upload/done", {}, { more: { Cookie: "" } })).error, "gone");
  const q = await ask({}, { who }); assert.equal((await say("/api/upload/done", { id: q.id }, { who })).error, "missing", "nothing arrived yet"); await carry(q.url, good); assert((await say("/api/upload/done", { id: q.id }, { who })).ok, "then it did"); assert((await say("/api/upload/done", { id: q.id }, { who })).ok, "asking twice is fine");
  await carry(q.url, Buffer.alloc(good.length)); assert(B.files.get(`waiting/${q.id}.mp4`).equals(good), "swapping the file after the check changes nothing"); await query("update uploads set created_at = now() - interval '30 minutes' where id = $1", [q.id]); await U.sweep(); assert.deepEqual(stored(q.id), [`waiting/${q.id}.mp4`], "the late swap is cleaned up");
  assert.equal((await ask({}, { more: { Origin: "https://elsewhere.com" } })).status, 403); console.log("Permits: one name, one type, one size, one sender, no swapping");

  // Things that aren't videos
  await wipe(); const pad = b => Buffer.concat([b, Buffer.alloc(Math.max(0, 2000 - b.length))]), ftyp = good.subarray(0, 32);
  for (const [name, body] of [["a page", pad(Buffer.from("<script>alert(1)</script>"))], ["a program", pad(Buffer.from("MZ"))], ["only the first bytes are right", Buffer.concat([ftyp, crypto.randomBytes(3000)])], ["cut off halfway", good.subarray(0, 9e5)], ["zeros", Buffer.alloc(5000)], ["an endless box", pad(Buffer.concat([ftyp, Buffer.from([255, 255, 255, 255]), Buffer.from("moov")]))]]) { const x = await whole({}, body); assert.equal(x.error, "file", name); assert.deepEqual(stored(x.id), [], name); }
  const edit = f => { const b = another(), i = b.indexOf("mvhd") + 4; f(b, i); return b; }; assert.equal((await whole({}, edit((b, i) => b.writeUInt32BE(b.readUInt32BE(i + 12) * 400, i + 16)))).error, "length"); assert.equal((await whole({}, edit((b, i) => b.writeUInt32BE(0, i + 12)))).error, "file");
  assert.equal((await whole({ moment: 99 })).error, "moment"); assert((await whole({}, good)).ok); assert.equal((await whole({ film: "Other" }, good)).error, "twice");
  for (const [d, e] of [[{ size: 30e6 }, "big"], [{ size: "12" }, "file"], [{ size: -5 }, "file"], [{ size: 1.5e6 + .5 }, "file"], [{ moment: "x" }, "moment"], [{ moment: -1 }, "moment"], [{ moment: 3, from: 9 }, "moment"], [{ film: "" }, "words"], [{ film: "..." }, "words"], [{ film: { a: 1 }, scene: null }, "words"], [{ film: "x".repeat(61) }, "long"], [{ film: "\u0905".repeat(58), scene: "\u0905".repeat(70) }, "long"], [{ by: "7" }, "words"]]) assert.equal((await ask(d)).error, e, JSON.stringify(d).slice(0, 60));
  console.log("Broken, fake, long, repeated and badly named videos: refused and deleted");

  // Names: whatever gets through must read back exactly the same, or the whole site stops publishing
  for (const f of ["3 Idiots", "Se7en", "Spider-Man: No Way Home", "2001 - A Space Odyssey", "\u0926\u093f\u0932 \u091a\u093e\u0939\u0924\u093e \u0939\u0948", "Am\u00e9lie", "../../etc/passwd", "AC/DC", "300", "x\u202Egpj.exe", "5 to 9", "-rf", "Yeh_Jawaani", "a - 5 - b", "\ud83c\udf89", "CON", "[skip ci]", "\u{1F600} party"]) for (const [scene, by] of [["All is well", ""], ["9", "Asha"], ["At 12", "2"], ["Part 2 - the end", "A - B"]]) { const w = writeName({ film: f, scene, by, moment: 12.5 }); if (w.error) continue; const k = readName(w.base); assert(!/[/\\:]|^\./.test(w.base), w.base); assert.equal(k.midnight, 12.5, w.base); assert.equal(k.film.toLowerCase(), w.film.toLowerCase()); }
  assert(writeName({ film: "3 Idiots", scene: "All is well", by: "", moment: 12.5 }).base); console.log("Strange names: safe, or refused with a reason");

  // Limits
  await wipe(); const me = jar(); for (let i = 0; i < 3; i++) assert((await whole({ film: "F" + i }, another(), me)).ok); assert.equal((await ask({}, { who: me })).error, "today"); assert((await ask({})).ok, "someone else still can");
  await wipe(); const race = await Promise.all(Array.from({ length: 16 }, () => ask({}, { who: me, from: "10.9.9.9" }))); assert.equal(race.filter(x => x.ok).length, 10, "16 taps at once don't get past the limit");
  await wipe(); await query("insert into uploads (id, state, film, scene, moment, size, net) select gen_random_uuid()::text, 'declined', 'x', 'x', 1, 1, $1 from generate_series(1, 20)", [U.scramble("10.8.8.8")]); assert.equal((await ask({}, { from: "10.8.8.8" })).error, "crowd"); assert((await ask({}, { from: "10.8.8.9" })).ok);
  await wipe(); await query("insert into uploads (id, state, film, scene, moment, size) select gen_random_uuid()::text, 'waiting', 'x', 'x', 1, 1 from generate_series(1, 39)"); const last = await Promise.all([ask({}), ask({}), ask({})]); assert.equal(last.filter(x => x.ok).length, 1, "only the 40th fits"); assert(last.some(x => x.error === "full")); assert.deepEqual(await (await fetch(s.url + "/api/upload")).json(), { open: false });
  await wipe(); await query("insert into uploads (id, state, film, scene, moment, size) select gen_random_uuid()::text, 'approved', 'x', 'x', 1, 1100000000 from generate_series(1, 2)"); assert.equal((await ask({})).error, "full", "2 GB is the end");
  assert((await query("select 1 from events where kind = 'upload-blocked' and detail = 'full'")).length); console.log("Limits: 3 a person, 20 a network, 40 waiting, 2 GB, also when everyone taps at once");

  // Privacy
  await wipe(); const z = await whole(); let zr = await row(z.id); assert(zr.net.length === 24 && !JSON.stringify(zr).includes("10.0.0.")); await query("update uploads set created_at = now() - interval '25 hours' where id = $1", [z.id]); await U.sweep(); zr = await row(z.id); assert.equal(zr.who + zr.net, ""); assert.notEqual(U.scramble("1.1.1.1", "2026-12-30"), U.scramble("1.1.1.1", "2026-12-31")); console.log("Who sent it: forgotten after 24 hours");

  // Approving
  await wipe(); const t = await whole(); await Promise.all([U.approve(t.id, rename("One")), U.approve(t.id, rename("Two"))]); r = await row(t.id); assert.equal(r.state, "approved"); await U.approve(t.id, rename("Three")); assert.notEqual((await row(t.id)).film, "Three", "already approved"); await U.putBack(t.id); assert.equal((await row(t.id)).state, "waiting"); assert.deepEqual(stored(t.id), [`waiting/${t.id}.mp4`]);
  await U.approve(t.id, { ...rename("One"), moment: "500" }); r = await row(t.id); assert.equal(r.state, "waiting"); assert(r.note.includes("inside the video")); await U.approve(t.id, { ...rename("One"), by: "7" }); assert((await row(t.id)).note.includes("file name")); await U.approve(t.id, { ...rename("One"), moment: "x" }); assert.equal((await row(t.id)).state, "waiting");
  const liar = another(); liar.fill(7, liar.indexOf("mdat") + 100, liar.indexOf("mdat") + 1.2e6); const l = await whole({}, liar); await U.approve(l.id, rename("Broken inside")); r = await row(l.id); assert.equal(r.state === "waiting" ? Boolean(r.note) : r.state === "approved", true); 
  B.fail(true); await U.approve(t.id, rename("One")); r = await row(t.id); assert.equal(r.state, "waiting", "bucket down"); assert(r.note); B.fail(false); await U.decline(t.id); await U.decline(t.id); assert.equal((await row(t.id)).state, "declined"); assert.deepEqual(stored(t.id), []); await U.approve(t.id, rename("One")); assert.equal((await row(t.id)).state, "declined", "gone means gone");
  assert(!fs.readdirSync(os.tmpdir()).some(f => f.startsWith("scene-")), "no temporary files left"); console.log("Approving: twice, with bad numbers, broken videos, bucket down: nothing breaks, nothing is lost");

  // Publishing
  await wipe(); const ready = async (film, start = "") => { const x = await whole({ film }); await U.approve(x.id, { ...rename(film), start }); assert.equal((await row(x.id)).state, "approved", (await row(x.id)).note); return x.id; }, c1 = await ready("Dil Se"), before = G.commits.length;
  for (const status of [401, 403, 500]) { G.fail(status); assert.equal(await U.publish(), "failed"); r = await row(c1); assert.equal(r.state, "approved"); assert(r.note.startsWith("Not published")); assert.equal(stored(c1).length, 3, "nothing deleted"); } G.fail(null);
  assert.equal((await Promise.all([U.publish(), U.publish()])).sort().join(), "none,sent"); assert.equal(G.commits.length, before + 1, "two admins, one commit");
  await query("update uploads set state = 'approved' where id = $1", [c1]); assert.equal(await U.publish(), "sent"); assert.equal(G.commits.length, before + 1, "already there: no second commit"); assert.equal((await row(c1)).state, "published");
  const c2 = await ready("Swades"); G.race(2); assert.equal(await U.publish(), "sent"); assert(Object.keys(G.now()).some(k => k.includes("pushed0")) && Object.keys(G.now()).some(k => k.includes("Swades")), "someone else pushed at the same moment: both stay");
  const c3 = await ready("Swades", "1"), c4 = await ready("Rockstar"); assert.equal(await U.publish(), "some"); assert((await row(c3)).note.includes("already on the site")); assert.equal((await row(c4)).state, "published"); const e1 = await ready("Yeh Jawaani Hai Deewani"); assert.equal((await row(e1)).state, "approved");
  await U.decline(c3); assert.equal(await U.publish(), "sent"); build(); console.log("Publishing: wrong token, two admins, a push in between, same scene twice: safe");

  // The deployment fails
  G.deploys(false); const d1 = await ready("Queen"); assert.equal(await U.publish(), "sent"); await U.sweep(); assert.equal((await row(d1)).state, "published"); assert.equal(stored(d1).length, 3, "kept until it's really live"); G.deploys(true); await U.sweep(); assert.equal((await row(d1)).state, "live"); assert.deepEqual(stored(d1), []); console.log("A failed deployment: nothing is deleted until the scene is live");

  // Servers that stop halfway, and things nobody touches
  await wipe(); const h = await whole(); for (const [state, to] of [["working", "waiting"], ["publishing", "approved"], ["removing", "live"], ["checking", "refused"]]) { await query("update uploads set state = $2, changed_at = now() - interval '16 minutes' where id = $1", [h.id, state]); await U.sweep(); assert.equal((await row(h.id)).state, to, state); }
  const old = await whole(); await query("update uploads set changed_at = now() - interval '15 days' where id = $1", [old.id]); await U.sweep(); assert.equal((await row(old.id)).state, "expired"); assert.deepEqual(stored(old.id), []);
  const lost = await ask({}); await carry(lost.url, good); await query("update uploads set created_at = now() - interval '21 minutes' where id = $1", [lost.id]); await U.sweep(); assert.equal((await row(lost.id)).state, "expired"); assert.deepEqual(stored(lost.id), []); console.log("Halfway stops, forgotten and abandoned uploads: tidied");

  // The dashboard itself
  const until = Date.now() + 1e6, Cookie = `club=${until}.${crypto.createHmac("sha256", "a-test-password").update("hackers-club-admin " + until).digest("hex")}`; await wipe(); await query("delete from events"); const x = await whole({ film: "<img src=x onerror=alert(1)>", by: "Asha" });
  const page = await fetch(s.url + "/admin/scenes", { headers: { Cookie } }), html = await page.text(); assert.equal(page.status, 200); assert(!html.includes("<img src=x")); assert(html.includes("X-Amz-Signature")); assert(page.headers.get("content-security-policy").includes("media-src"));
  for (const secret of [B.env.UPLOADS_SECRET, "test-token", "a-test-password"]) assert(!html.includes(secret), "no secrets in the page");
  const action = html.match(/name="\$ACTION_ID_(\w+)"/)?.[1] || html.match(/\$ACTION_ID_(\w+)/)?.[1]; assert(action); for (const id of new Set([...html.matchAll(/\$ACTION_ID_(\w+)/g)].map(m => m[1]))) { const f = new FormData(); f.set("$ACTION_ID_" + id, ""); f.set("id", x.id); f.set("on", "0"); await fetch(s.url + "/admin/scenes", { method: "POST", body: f, redirect: "manual", headers: { Origin: s.url } }); } assert.equal((await row(x.id)).state, "waiting", "buttons do nothing without the login"); assert(await U.switchedOn());
  B.fail(true); assert.equal((await fetch(s.url + "/new-year")).status, 200); assert.equal((await fetch(s.url + "/")).status, 200); B.fail(false); console.log("Dashboard: private, no secrets in it, buttons check the login");
  console.log("Uploads: all good");
} catch (e) { if (e) { console.error(e); process.exitCode = 1; } } finally { await s.stop(); B.stop(); G.stop(); process.exit(); }
