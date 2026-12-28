import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { tooMany } from "./limit.mjs";

const DAYS = 14;

const secret = () => process.env.ADMIN_PASSWORD || "";
// The cookie is an end date plus a signature, so an old or edited one stops working. Changing the password logs everyone out.
const stamp = until => `${until}.${crypto.createHmac("sha256", secret()).update("hackers-club-admin " + until).digest("hex")}`;
const same = (a, b) => { const h = x => crypto.createHash("sha256").update(String(x)).digest(); return crypto.timingSafeEqual(h(a), h(b)); };

export const strong = () => secret().length >= 12;
export async function allowed() { const c = (await cookies()).get("club")?.value; const until = Number(c?.split(".")[0]); return strong() && until > Date.now() && same(c, stamp(until)); }
export async function enter(password) {
  if (tooMany(await headers(), "login", 10, 600)) return false;
  if (!strong() || !same(password, secret())) { await new Promise(r => setTimeout(r, 1000)); return false; }
  (await cookies()).set("club", stamp(Date.now() + DAYS * 864e5), { httpOnly: true, secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIE, sameSite: "strict", path: "/admin", maxAge: DAYS * 86400 });
  return true;
}
export async function leave() { (await cookies()).set("club", "", { path: "/admin", maxAge: 0 }); }
