import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readClips, readName } from "../lib/clips.mjs";
import assert from "node:assert/strict";
import { start } from "./server.mjs";

const s = await start(), id = n => String(n).repeat(32).slice(0, 32);
const post = async (path, body, headers = {}) => { const r = await fetch(s.url + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
const clip = readClips().clips[0].file, all = async () => (await s.db.query("select * from signups order by created_at")).rows;
try {
  // Many people at once, on a brand new database
  const crowd = await Promise.all(Array.from({ length: 12 }, (_, i) => post("/api/join", { step: 1, id: id("x") .slice(0, 20) + i, email: `p${i}@x.com`, doing: "Working" })));
  assert(crowd.every(r => r.ok), "everyone at once"); assert.equal((await all()).length, 12);

  assert((await post("/api/join", { step: 1, id: id("a"), email: " Asha@X.com ", doing: "Studying", from: "instagram" })).ok);
  assert((await post("/api/join", { step: 2, id: id("a"), place: "DJ Sanghvi", field: "IT", year: "4th year", phone: "+91 98765 43210", help: "Design" })).ok);
  let a = (await all()).find(r => r.email === "asha@x.com");
  assert.equal([a.doing, a.place, a.field, a.year, a.phone, a.volunteer, a.source].join("|"), "Studying|DJ Sanghvi|IT|4th year|+91 98765 43210|Design|instagram");

  // A stranger types Asha's email: her row stays hers, and she can still add to it
  assert((await post("/api/join", { step: 1, id: id("b"), email: "asha@x.com" })).ok);
  assert((await post("/api/join", { step: 2, id: id("b"), place: "Hacked", phone: "666" })).ok);
  assert((await post("/api/join", { step: 2, id: id("a"), linkedin: "in/asha", place: "Changed" })).ok);
  a = (await all()).find(r => r.id === id("a"));
  assert.equal([a.place, a.phone, a.linkedin].join("|"), "DJ Sanghvi|+91 98765 43210|in/asha", "nobody can touch someone else's signup"); assert.equal((await all()).length, 14);

  assert.equal((await post("/api/join", { step: 1, id: id("c"), email: "nope" })).error, "email");
  assert.equal((await post("/api/join", { step: 2, id: id("z") })).error, "unknown");
  assert.equal((await post("/api/join", "{broken")).status, 400);
  assert.equal((await post("/api/join", { email: "x".repeat(6000) })).status, 413);
  assert.equal((await post("/api/join", { step: 1, id: id("d"), email: "d@x.com" }, { Origin: "https://elsewhere.com" })).status, 403);
  assert((await post("/api/join", { step: 1, id: id("e"), email: "bot@x.com", website: "spam" })).ok); assert.equal((await all()).length, 14, "bots are ignored");
  assert((await post("/api/join", { step: 1, id: id("f"), email: "f@x.com", doing: "'); drop table signups; --" })).ok); assert.equal((await all()).length, 15);
  assert((await post("/api/request", { film: "Om Shanti Om", scene: "Picture abhi baaki hai" })).ok);
  assert.equal((await post("/api/request", { film: "", scene: "x" })).error, "empty");

  // YouTube scenes: any kind of link, sensible times, nothing public before a yes
  const yt = (d = {}) => post("/api/links", { youtube: "https://youtu.be/2zHHkSu1br4?t=48", film: "Gatsby", scene: "The toast", from: 48.8, moment: 67.5, end: 92, ...d });
  assert((await yt()).ok); assert.equal((await yt()).error, "twice"); assert.equal((await yt({ youtube: "https://evil.com/watch?v=2zHHkSu1br4" })).error, "link"); assert.equal((await yt({ moment: 10 })).error, "moment"); assert.equal((await yt({ end: 5 })).error, "end"); assert.equal((await yt({ film: "" })).error, "empty");
  assert.deepEqual(await (await fetch(s.url + "/api/links")).json(), [], "a scene waits for a yes"); await s.db.query("update links set state = 'live'"); const [on] = await (await fetch(s.url + "/api/links")).json(); assert.equal([on.film, on.youtube, on.from, on.moment, on.end].join("|"), "Gatsby|2zHHkSu1br4|48.8|67.5|92");

  assert((await post("/api/event", { kind: "share", scene: "yjhd", detail: "WhatsApp" })).ok); assert.equal((await post("/api/event", { kind: "spy" })).error, "kind");

  const shut = await fetch(s.url + "/admin"); assert(!(await shut.text()).includes("asha@x.com"), "dashboard is private");
  assert.equal((await fetch(s.url + "/admin/export")).status, 401); assert.equal((await fetch(s.url + "/admin/export", { headers: { Cookie: "club=guess" } })).status, 401);
  for (const p of ["/", "/new-year", "/new-year/add", clip]) assert.equal((await fetch(s.url + p)).status, 200, p);
  assert(!(await (await fetch(s.url + "/new-year")).text()).includes("__CLIPS__"));
  assert((await post("/api/event", { kind: "speed", scene: "yjhd", detail: "Under 10 seconds" })).ok);
  // Security
  for (const p of ["/", "/new-year", "/new-year/add", "/admin", clip]) {
    const h = (await fetch(s.url + p)).headers; assert(h.get("content-security-policy"), "CSP on " + p); assert.equal(h.get("x-content-type-options"), "nosniff", p); assert.equal(h.get("x-frame-options"), "DENY", p);
  }
  const crypto = await import("node:crypto"), sign = (t, key) => `club=${t}.${crypto.createHmac("sha256", key).update("hackers-club-admin " + t).digest("hex")}`;
  const door = async Cookie => (await fetch(s.url + "/admin/export", { headers: { Cookie } })).status, soon = Date.now() + 1e6;
  assert.equal(await door(sign(soon, "a-test-password")), 200, "a real login opens"); assert.equal(await door(sign(Date.now() - 1, "a-test-password")), 401, "old logins stop working");
  assert.equal(await door(sign(soon, "wrong")), 401); assert.equal(await door(sign(soon, "a-test-password").replace(String(soon), String(soon + 5))), 401, "the end date can't be edited"); assert.equal(await door("club=undefined"), 401);
  const flood = await Promise.all(Array.from({ length: 200 }, () => post("/api/request", { film: "spam", scene: "x" }))); assert(flood.filter(r => r.ok).length <= 10, "floods are slowed"); assert.equal(flood.at(-1).status, 429);
  console.log("API: all good");
} finally { await s.stop(); }

const off = await start({ DATABASE_URL: "", ADMIN_PASSWORD: "short" });
try {
  const r = await fetch(off.url + "/api/join", { method: "POST", body: JSON.stringify({ step: 1, id: id("a"), email: "a@b.co" }) });
  assert.equal((await r.json()).error, "setup"); assert((await (await fetch(off.url + "/admin")).text()).includes("Set a password first"));
  console.log("Without a database: says so clearly");
} finally { await off.stop(); }
// Hostile files in a clip pull request must fail the check that runs before every deploy
const evil = fs.mkdtempSync(path.join(os.tmpdir(), "clips-")), dir = path.join(evil, "public/clips"); fs.cpSync("public/clips", dir, { recursive: true }); fs.cpSync("content", path.join(evil, "content"), { recursive: true });
const check = () => spawnSync(process.execPath, [path.resolve("scripts/check.mjs")], { cwd: evil, encoding: "utf8" });
assert.equal(check().status, 0, "good clips pass");
for (const [name, body] of [["x.html", "<script>1</script>"], ["x.svg", "<svg/>"], ["fake.mp4", "not a video"], ["wake up sid.mov", "x"], ["fake.jpg", "<script>"], ["x.mp4.html", "x"]]) { fs.writeFileSync(path.join(dir, name), body); const r = check(); assert.equal(r.status, 1, name); assert(r.stderr.includes(name), name); fs.rmSync(path.join(dir, name)); }
fs.symlinkSync("/etc/passwd", path.join(dir, "x - 1.yaml")); assert.equal(check().status, 1, "links are refused");
console.log("Hostile clip files: refused");
for (const n of ["Om Shanti Om - Picture abhi baaki hai - 12.5", "om shanti om - picture abhi baaki hai - 12.5s", "OM_SHANTI_OM - PICTURE ABHI BAAKI HAI - 12,5", "  om shanti om –  picture abhi baaki hai – at 12.5 "]) { const r = readName(n); assert.deepEqual([r.film, r.scene, r.midnight], ["Om Shanti Om", "Picture abhi baaki hai", 12.5], n); }
assert.deepEqual({ ...readName("3 Idiots - All is well - 5 to 1m12.5 - Asha") }, { film: "3 Idiots", scene: "All is well", midnight: 72.5, start: 5, by: "Asha" }); assert.equal(readName("wake up sid"), null);
const real = fs.readdirSync(dir).find(f => f.endsWith(".mp4")); fs.rmSync(path.join(dir, "x - 1.yaml")); fs.copyFileSync(path.join(dir, real), path.join(dir, "wake up sid.MP4")); let c = check(); assert.equal(c.status, 1); assert(c.stderr.includes("Name it like this"));
fs.renameSync(path.join(dir, "wake up sid.MP4"), path.join(dir, "WAKE UP SID - rain - 2.MP4")); c = check(); assert.equal(c.status, 0, c.stderr); assert(c.stdout.includes("wake-up-sid"));
console.log("Messy clip names: understood");
const list = path.join(evil, "content/dares.txt"), first = fs.readFileSync(list, "utf8");
fs.writeFileSync(list, first + "  - Dance   badly in public.\r\n\n"); assert.equal(check().status, 0, "a pasted bullet, extra spaces and Windows line ends are fine");
for (const [line, why] of [["<script>alert(1)</script>", "only words"], ["Visit https://spam.com", "only words"], ["x".repeat(91), "under 90"], ["start before YOU feel ready, nobody feels ready", "already in the list"]]) { fs.writeFileSync(list, first + line + "\n"); const r = check(); assert.equal(r.status, 1, line); assert(r.stderr.includes(why), r.stderr); }
console.log("Dares and rules: checked");
process.exit(0);
