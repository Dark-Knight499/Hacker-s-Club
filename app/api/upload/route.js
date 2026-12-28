import crypto from "node:crypto";
import { cookies } from "next/headers";
import { form } from "../../../lib/api.mjs";
import { isOpen, permit, sweep } from "../../../lib/uploads.mjs";

export const dynamic = "force-dynamic";
export const GET = async () => { let open = false; try { open = await isOpen(); } catch (e) { console.error("uploads:", e.message); } return Response.json({ open }, { headers: { "Cache-Control": "no-store" } }); };

// Asks for a permit. The video itself goes straight to the bucket and never comes through here.
export const POST = form(async (d, request) => {
  const jar = await cookies(); let who = jar.get("sender")?.value;
  // A random number for one day, only to count 3 a day. It says nothing about the person.
  if (!/^[0-9a-f]{32}$/.test(who || "")) jar.set("sender", who = crypto.randomBytes(16).toString("hex"), { httpOnly: true, secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIE, sameSite: "strict", path: "/api/upload", maxAge: 86400 });
  if (Math.random() < .1) await sweep().catch(() => {});
  return permit(d, who, request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown");
}, "upload", 30);
