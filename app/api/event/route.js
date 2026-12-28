import { form, clean } from "../../../lib/api.mjs";
import { query } from "../../../lib/db.mjs";

const KINDS = ["pick", "rehearse", "midnight", "share", "dare", "speed", "finale", "stay", "depth", "device", "form"];
export const POST = form(async d => {
  if (!KINDS.includes(d.kind)) return "kind";
  await query("insert into events (kind, scene, detail) values ($1, $2, $3)", [d.kind, clean(d.scene, 50), clean(d.detail, 30)]);
}, "event", 200);
