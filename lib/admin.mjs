import crypto from "node:crypto";
import { cookies } from "next/headers";

const secret = () => process.env.ADMIN_PASSWORD || "";
const stamp = () => crypto.createHmac("sha256", secret()).update("hackers-club-admin").digest("hex");
const same = (a, b) => { const h = x => crypto.createHash("sha256").update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };

export const strong = () => secret().length >= 12;
export async function allowed() { const c = (await cookies()).get("club")?.value; return strong() && Boolean(c) && same(c, stamp()); }
export async function enter(password) {
  if (!strong() || !same(password, secret())) { await new Promise(r => setTimeout(r, 1000)); return false; }
  (await cookies()).set("club", stamp(), { httpOnly: true, secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIE, sameSite: "strict", path: "/admin", maxAge: 60 * 60 * 24 * 14 });
  return true;
}
export async function leave() { (await cookies()).set("club", "", { path: "/admin", maxAge: 0 }); }
