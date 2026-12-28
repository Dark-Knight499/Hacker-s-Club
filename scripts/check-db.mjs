// npm run db: can this computer reach the database, and can it save a signup?
// Adds one test signup and removes it again. Never prints the password or the connection string.
import fs from "node:fs";
for (const f of [".env.local", ".env"]) if (fs.existsSync(f)) process.loadEnvFile(f); // .env.local wins, like in Next.js
const stop = why => { console.error("\nNot working yet: " + why + "\n"); process.exit(1); };
if (!process.env.DATABASE_URL) stop("DATABASE_URL is empty. Copy .env.example to .env and fill it in.");
const { query } = await import("../lib/db.mjs"), id = "check-" + Date.now() + "-please-ignore";
try {
  await query("insert into signups (id, email, source) values ($1, $2, 'check')", [id, id + "@example.com"]);
  const saved = (await query("select email from signups where id = $1", [id])).length === 1;
  await query("delete from signups where id = $1", [id]);
  if (!saved) stop("the test signup didn't save.");
  const [n] = await query("select count(*)::int as n from signups");
  console.log(`\nThe database works. A test signup was saved, read back and removed. Real signups so far: ${n.n}.`);
  console.log((process.env.ADMIN_PASSWORD || "").length >= 12 ? "ADMIN_PASSWORD is set, so /admin will open.\n" : "ADMIN_PASSWORD needs at least 12 characters before /admin will open.\n");
  process.exit(0);
} catch (e) {
  await query("delete from signups where id = $1", [id]).catch(() => {});
  stop(e.code === "28P01" ? "the password is wrong. Copy a fresh connection string from Neon." : ["ENOTFOUND", "ETIMEDOUT", "ECONNREFUSED", "EAI_AGAIN"].includes(e.code) || /timeout/i.test(e.message) ? "couldn't reach the database. Check your internet, or try another Wi-Fi (some colleges block databases)." : e.message);
}
