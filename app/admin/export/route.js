import { allowed } from "../../../lib/admin.mjs";
import { query } from "../../../lib/db.mjs";

export const dynamic = "force-dynamic";
export async function GET(request) {
  if (!(await allowed())) return new Response("Log in at /admin first", { status: 401 });
  const cookies = new URL(request.url).searchParams.get("what") === "cookies";
  const cols = cookies ? ["created_at", "sting", "head", "idea", "control", "goal", "block", "scene", "slowest", "seconds", "hour", "source"] : ["created_at", "email", "phone", "doing", "place", "field", "year", "linkedin", "volunteer", "source"];
  const rows = await query(`select ${cols.join(", ")} from ${cookies ? "fortunes" : "signups"} order by created_at`);
  // The quote mark stops Excel from running anything a visitor typed, and keeps the + in phone numbers.
  const cell = v => { const s = v instanceof Date ? v.toISOString() : String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
  return new Response("\ufeff" + [cols.join(","), ...rows.map(r => cols.map(c => cell(r[c])).join(","))].join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="hackers-club-${cookies ? "cookies" : "signups"}.csv"` } });
}
