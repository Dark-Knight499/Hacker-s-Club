// GET: the YouTube scenes that were approved. POST: someone sends one in.
import { form } from "../../../lib/api.mjs";
import { live, send } from "../../../lib/links.mjs";

export const dynamic = "force-dynamic";
export async function GET() {
  try { return Response.json(await live(), { headers: { "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=300" } }); }
  catch (e) { console.error("links:", e.message); return Response.json([], { headers: { "Cache-Control": "no-store" } }); }
}
export const POST = form(send, "link", 6);
