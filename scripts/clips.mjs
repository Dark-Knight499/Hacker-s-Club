// npm run clips                          every scene: its video, its permission, and whether it can go online
// npm run clips -- https://the-site.com  also downloads each video from the live site and compares it with the one here
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { listedScenes, readClips, slug } from "../lib/clips.mjs";

const site = process.argv[2], hash = b => crypto.createHash("sha256").update(b).digest("hex"), key = c => slug(`${c.film} ${c.scene}`);
const { clips } = readClips(), list = listedScenes();
let git = ""; try { git = execFileSync("git", ["ls-files", "-z", "public/clips"], { encoding: "utf8", env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" } }); } catch {}
const pushed = new Set(git.split("\0")), live = site ? await fetch(new URL("/api/clips", site), { cache: "no-store" }).then(r => r.json()).then(j => j.clips || j) : [];
const rows = [];
for (const l of list) {
  const c = clips.find(c => key(c) === key(l)), file = c?.file && path.join("public", decodeURIComponent(c.file)), yes = String(l.permission || "waiting").trim(), ok = yes.toLowerCase() !== "waiting";
  const row = { film: l.film, video: file ? `${(fs.statSync(file).size / 1e6).toFixed(1)} MB` : "missing", permission: ok ? yes : "waiting", git: file && pushed.has(file.split(path.sep).join("/")) ? "yes" : "no" };
  row.status = !file ? "no video here" : ok ? (row.git === "yes" ? "online after a push" : "READY") : row.git === "yes" ? "ONLINE WITHOUT A RECORD" : "waiting";
  if (site) {
    const there = live.find(c => key(c) === key(l));
    row.live = !there ? "not on the site" : !there.file ? "YouTube" : !file ? "video" : await fetch(new URL(there.file, site)).then(async r => !r.ok ? `error ${r.status}` : hash(Buffer.from(await r.arrayBuffer())) === hash(fs.readFileSync(file)) ? "same video" : "DIFFERENT video");
  }
  rows.push({ ...row, file });
}
console.table(rows.map(({ file, ...r }) => r));
const n = s => rows.filter(r => r.status === s).length;
console.log(`${rows.length} scenes, ${rows.filter(r => r.file).length} videos here. Ready: ${n("READY")}. Waiting for permission: ${n("waiting")}. Online without a record: ${n("ONLINE WITHOUT A RECORD")}.`);
const ready = rows.filter(r => r.status === "READY"); if (ready.length) console.log("\nTo put the ready ones online:\n" + ready.map(r => `  git add -f "${r.file.split(path.sep).join("/")}"`).join("\n") + "\n  git commit -m \"Add licensed scenes\"\n  git push");
