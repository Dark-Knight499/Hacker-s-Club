import { allowed } from "../../../lib/admin.mjs";
import { query } from "../../../lib/db.mjs";

export const dynamic = "force-dynamic";
export async function GET() {
  if (!(await allowed())) return new Response("Log in at /admin first", { status: 401 });
  const cols = ["created_at", "email", "phone", "doing", "place", "field", "year", "linkedin", "volunteer", "source"];
  const rows = await query(`select ${cols.join(", ")} from signups order by created_at`);
  // The quote mark stops Excel from running anything a visitor typed, and keeps the + in phone numbers.
  const cell = v => { const s = v instanceof Date ? v.toISOString() : String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
  return new Response("\ufeff" + [cols.join(","), ...rows.map(r => cols.map(c => cell(r[c])).join(","))].join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="hackers-club-signups.csv"` } });
}
