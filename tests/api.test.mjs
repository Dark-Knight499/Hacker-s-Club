import assert from "node:assert/strict";
import { start } from "./server.mjs";

const s = await start(), id = n => String(n).repeat(32).slice(0, 32);
const post = async (path, body, headers = {}) => { const r = await fetch(s.url + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
const all = async () => (await s.db.query("select * from signups order by created_at")).rows;
try {
  // Many people at once, on a brand new database
  const crowd = await Promise.all(Array.from({ length: 12 }, (_, i) => post("/api/join", { step: 1, id: id("x") .slice(0, 20) + i, email: `p${i}@x.com`, doing: "Working" })));
  assert(crowd.every(r => r.ok), "everyone at once"); assert.equal((await all()).length, 12);

  assert((await post("/api/join", { step: 1, id: id("a"), email: " Asha@X.com ", doing: "Studying", from: "instagram" })).ok);
  assert((await post("/api/join", { step: 2, id: id("a"), place: "DJ Sanghvi", field: "IT", year: "4th year", phone: "+91 98765 43210", help: "Design" })).ok);
  let a = (await all()).find(r => r.email === "asha@x.com");
  assert.equal([a.doing, a.place, a.field, a.year, a.phone, a.volunteer, a.source].join("|"), "Studying|DJ Sanghvi|IT|4th year|+91 98765 43210|Design|instagram");

  assert((await post("/api/join", { step: 1, id: id("b"), email: "asha@x.com" })).ok);
  assert((await post("/api/join", { step: 2, id: id("b"), place: "Hacked", linkedin: "in/asha" })).ok);
  a = (await all()).find(r => r.email === "asha@x.com");
  assert.equal(a.place, "DJ Sanghvi", "details can't be overwritten"); assert.equal(a.linkedin, "in/asha"); assert.equal((await all()).length, 13, "same email, one row");

  assert.equal((await post("/api/join", { step: 1, id: id("c"), email: "nope" })).error, "email");
  assert.equal((await post("/api/join", { step: 2, id: id("z") })).error, "unknown");
  assert.equal((await post("/api/join", "{broken")).status, 400);
  assert.equal((await post("/api/join", { email: "x".repeat(6000) })).status, 413);
  assert.equal((await post("/api/join", { step: 1, id: id("d"), email: "d@x.com" }, { Origin: "https://elsewhere.com" })).status, 403);
  assert((await post("/api/join", { step: 1, id: id("e"), email: "bot@x.com", website: "spam" })).ok); assert.equal((await all()).length, 13, "bots are ignored");
  assert((await post("/api/join", { step: 1, id: id("f"), email: "f@x.com", doing: "'); drop table signups; --" })).ok); assert.equal((await all()).length, 14);
  assert((await post("/api/request", { film: "Om Shanti Om", scene: "Picture abhi baaki hai" })).ok);
  assert.equal((await post("/api/request", { film: "", scene: "x" })).error, "empty");

  const answers = { sting: "never", head: "next", idea: "build", control: "both", goal: "make", block: "alone" };
  assert.equal((await post("/api/fortune", { answers: { ...answers, goal: "rich" } })).error, "answers");
  for (let i = 0; i < 30; i++) { const r = await post("/api/fortune", { answers: { ...answers, block: i % 3 ? "alone" : "time" }, scene: "yjhd", slowest: "block", seconds: 31.4, hour: 14, email: "leak@x.com" }); assert(r.ok); assert.equal(r.crowd, i === 29 ? 67 : null); }
  const saved = (await s.db.query("select * from fortunes")).rows; assert.equal(saved.length, 30); assert(!JSON.stringify(saved).includes("leak@"), "cookies hold no names");
  assert((await post("/api/event", { kind: "share", scene: "yjhd", detail: "WhatsApp" })).ok); assert.equal((await post("/api/event", { kind: "spy" })).error, "kind");

  const shut = await fetch(s.url + "/admin"); assert(!(await shut.text()).includes("asha@x.com"), "dashboard is private");
  assert.equal((await fetch(s.url + "/admin/export")).status, 401); assert.equal((await fetch(s.url + "/admin/export", { headers: { Cookie: "club=guess" } })).status, 401);
  for (const p of ["/", "/new-year", "/new-year/add", "/contribute", "/clips/yjhd.mp4"]) assert.equal((await fetch(s.url + p)).status, 200, p);
  assert(!(await (await fetch(s.url + "/new-year")).text()).includes("__CLIPS__"));
  console.log("API: all good");
} finally { await s.stop(); }

const off = await start({ DATABASE_URL: "", ADMIN_PASSWORD: "short" });
try {
  const r = await fetch(off.url + "/api/join", { method: "POST", body: JSON.stringify({ step: 1, id: id("a"), email: "a@b.co" }) });
  assert.equal((await r.json()).error, "setup"); assert((await (await fetch(off.url + "/admin")).text()).includes("Set a password first"));
  console.log("Without a database: says so clearly");
} finally { await off.stop(); }
process.exit(0);
