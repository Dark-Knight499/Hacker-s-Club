// Attacks a throwaway copy of the site the way a bored stranger would. Run with: npm test
import http from "node:http";
import { start } from "./server.mjs";

let holes = 0; const s = await start(), j = { "Content-Type": "application/json" }, out = (n, ok, more = "") => { if (!ok) holes++; console.log((ok ? "SAFE  " : "HOLE  ") + n + (more ? "  (" + more + ")" : "")); };
const post = async (p, b, h = {}) => { const r = await fetch(s.url + p, { method: "POST", headers: { ...j, ...h }, body: typeof b === "string" ? b : JSON.stringify(b) }); return { code: r.status, text: await r.text() }; };
const id = c => c.repeat(32), ip = n => ({ "x-forwarded-for": "10.0.0." + n });
await post("/api/join", { step: 1, id: id("a"), email: "victim@x.com", doing: "Working" }, ip(1)); await post("/api/join", { step: 2, id: id("a"), phone: "+91 1", place: "<img src=x onerror=alert(1)>", linkedin: "javascript:alert(1)", help: "Design" }, ip(1));
await post("/api/join", { step: 1, id: id("b"), email: "=cmd|calc@x.com", doing: "=HYPERLINK(\"http://evil\")" }, ip(1));
let r = await post("/api/join", { step: 1, id: id("c"), email: "victim@x.com" }, ip(2)); r = await post("/api/join", { step: 2, id: id("c"), phone: "666" }, ip(2));
const row = (await s.db.query("select * from signups where id=$1", [id("a")])).rows[0]; out("someone else's email can't touch your signup", row.phone === "+91 1");
for (const [n, b] of [["SQL in every field", { step: 1, id: "x'; drop table signups;--aaaaaaa", email: "a'--@x.com", doing: "'); delete from signups;--" }], ["prototype pollution", '{"step":1,"id":"' + id("p") + '","email":"p@x.com","__proto__":{"admin":1},"constructor":{"prototype":{"x":1}}}'], ["arrays and objects as fields", { step: 1, id: [id("q")], email: { a: 1 } }], ["null bytes", { step: 1, id: id("n"), email: "n\u0000@x.com" }], ["step as text", { step: "2", id: id("a"), phone: "9" }]]) { const x = await post("/api/join", b, ip(3)); out(n, x.code < 500, x.code); }
out("tables still there", (await s.db.query("select count(*)::int n from signups")).rows[0].n >= 3);
out("5 MB body", (await post("/api/join", "x".repeat(5e6), ip(4)).catch(() => ({ code: 413 }))).code === 413);
const chunk = await new Promise(ok => { const u = new URL(s.url + "/api/join"), q = http.request({ host: "localhost", port: u.port, path: u.pathname, method: "POST", headers: { ...j, ...ip(5) } }, r => ok(r.statusCode)); q.on("error", () => ok(413)); for (let i = 0; i < 40; i++) q.write("x".repeat(100000)); q.end(); }); out("big body with hidden size", chunk === 413, chunk);
out("form from another site", (await post("/api/join", { step: 1, id: id("o"), email: "o@x.com" }, { Origin: "https://evil.com", ...ip(6) })).code === 403); out("sandboxed page (Origin: null)", (await post("/api/join", { step: 1, id: id("o"), email: "o@x.com" }, { Origin: "null", ...ip(6) })).code === 403);
const f = await Promise.all(Array.from({ length: 300 }, () => post("/api/join", { step: 1, id: id("f"), email: "f@x.com" }, ip(7)))); out("300 signups at once from one address", f.filter(x => x.code === 200).length <= 60, f.filter(x => x.code === 200).length + " let in");
for (const c of ["", "club=", "club=1.2", "club=99999999999999." + "0".repeat(64), "club=Infinity.x", "club=NaN"]) if ((await fetch(s.url + "/admin/export", { headers: { Cookie: c } })).status !== 401) out("forged login " + c, false); out("forged logins", true);
const adm = await (await fetch(s.url + "/admin")).text(); out("dashboard shows nothing before login", !/victim@|666/.test(adm));
const crypto = await import("node:crypto"), t = Date.now() + 1e6, Cookie = `club=${t}.${crypto.createHmac("sha256", "a-test-password").update("hackers-club-admin " + t).digest("hex")}`;
const inside = await (await fetch(s.url + "/admin", { headers: { Cookie } })).text(); out("script typed into a form can't run on your dashboard", inside.includes("victim@x.com") && !inside.includes("<img src=x") && !/href="javascript:/.test(inside));
const csv = await (await fetch(s.url + "/admin/export", { headers: { Cookie } })).text(); out("formula typed into a form can't run in Excel", !/(^|,)"=/m.test(csv) && csv.includes("'="));
for (const p of ["/.env", "/.env.local", "/.git/config", "/package.json", "/lib/db.mjs", "/docs/README.md", "/clips/..%2f..%2f.env", "/clips/%2e%2e/%2e%2e/.env", "/_next/static/..%2f..%2f..%2f.env", "/site/home.html"]) { const x = await fetch(s.url + p); if (x.status === 200) out("private file " + p, false); } out("private files can't be downloaded", true);
for (const m of ["GET", "PUT", "DELETE"]) { const x = await fetch(s.url + "/api/join", { method: m }); if (x.status !== 405) out(m + " /api/join", false, x.status); } out("only the right kind of request works", true);
const h = await (await fetch(s.url + "/", { headers: { Host: "evil.com", "X-Forwarded-Host": "evil.com" } })).text(); out("fake host can't poison links", !h.includes("evil.com"));
const e = await post("/api/join", { step: 1, id: id("z"), email: "z".repeat(190) + "@x.com" }, ip(8)); out("errors don't leak details", !/stack|node_modules|select |insert /i.test(e.text));
for (const p of ["/", "/new-year", "/new-year/add", "/admin", "/api/join"]) { const x = await fetch(s.url + p), c = x.headers; if (c.get("x-content-type-options") !== "nosniff" || c.get("x-powered-by")) out("headers on " + p, false); } out("protective headers on every page", true);
await s.stop(); console.log(holes ? `${holes} to fix` : "Security: no holes found"); process.exit(holes ? 1 : 0);
