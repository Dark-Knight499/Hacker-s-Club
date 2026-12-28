// Serves the hand-built pages in site/.
import fs from "node:fs";
import path from "node:path";

const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = process.env.SITE_URL || (HOST ? `https://${HOST}` : "http://localhost:3000");

export function page(file, extra = {}) {
  let html = fs.readFileSync(path.join(process.cwd(), "site", file), "utf8").replaceAll("__SITE__", SITE);
  for (const [k, v] of Object.entries(extra)) html = html.replaceAll(`__${k}__`, () => JSON.stringify(v).replace(/</g, "\\u003c"));
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
