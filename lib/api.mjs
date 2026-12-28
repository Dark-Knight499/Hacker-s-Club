import { connected } from "./db.mjs";
import { tooMany } from "./limit.mjs";

export const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);
const say = (body, status = 200) => Response.json(body, { status });

// Shared checks for every form: same site only, small, real JSON, no bots.
// A whole college can share one address, so the limits per minute are generous.
export const form = (save, name, max) => async request => {
  const origin = request.headers.get("origin");
  try { if (origin && new URL(origin).host !== request.headers.get("host")) return say({ ok: false, error: "origin" }, 403); } catch { return say({ ok: false, error: "origin" }, 403); }
  if (tooMany(request.headers, name, max)) return say({ ok: false, error: "slow" }, 429);
  if (Number(request.headers.get("content-length")) > 20000) return say({ ok: false, error: "size" }, 413);
  const raw = await request.text();
  if (raw.length > 5000) return say({ ok: false, error: "size" }, 413);
  let data;
  try { data = JSON.parse(raw); } catch { data = null; }
  if (!data || typeof data !== "object") return say({ ok: false, error: "json" }, 400);
  if (data.website) return say({ ok: true }); // the hidden field only bots fill in
  if (!connected()) return say({ ok: false, error: "setup" }, 503);
  try { const out = await save(data, request); return typeof out === "string" ? say({ ok: false, error: out }, 400) : say({ ok: true, ...out }); }
  catch (e) { console.error("form:", e.message); return say({ ok: false, error: "server" }, 500); }
};
