// Serves the hand-built pages in site/.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const SITE = process.env.SITE_URL || (HOST ? `https://${HOST}` : "http://localhost:3000");

// "extra" goes into scripts as data. "lists" become <li> lines. Both are escaped, so words stay words.
const safe = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export function page(file, extra = {}, lists = {}, sendTo = "") {
  let html = fs.readFileSync(path.join(process.cwd(), "site", file), "utf8").replace(/\r\n/g, "\n"); // Windows line ends would make the browser refuse the scripts
  // One pass, so text inside a clip can never be filled in as if it were part of the page.
  html = html.replace(/__([A-Z]+)__/g, (all, k) => k === "SITE" ? SITE : Object.hasOwn(extra, k) ? JSON.stringify(extra[k]).replace(/</g, "\\u003c") : Object.hasOwn(lists, k) ? lists[k].map(l => `\n    <li>${safe(l)}</li>`).join("") + "\n  " : all);
  // Only the scripts written in this page may run. Anything injected later is refused by the browser.
  const own = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash("sha256").update(m[1]).digest("base64")}'`);
  const rules = [
    "default-src 'self'", `script-src 'self' ${own.join(" ")} https://www.gstatic.com https://www.youtube.com`, "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net", "font-src https://cdn.jsdelivr.net",
    "img-src 'self' data: blob: https://i.ytimg.com", "media-src 'self' blob:", "frame-src https://www.youtube.com https://www.youtube-nocookie.com", `connect-src 'self' ${sendTo}`.trim(), "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
  ];
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": rules.join("; ") } });
}
