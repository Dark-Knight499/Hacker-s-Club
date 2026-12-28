import { form, clean } from "../../../lib/api.mjs";
import { query } from "../../../lib/db.mjs";
import { QUESTIONS, KEYS } from "../../../lib/fortune.mjs";

const whole = (v, max) => Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : null;

export const POST = form(async d => {
  const a = d.answers || {};
  if (!QUESTIONS.every(q => Object.hasOwn(q.options, a[q.key]))) return "answers";
  // No name, no email, no IP address, nothing that links this to a signup.
  await query(`insert into fortunes (${KEYS.join(", ")}, scene, slowest, seconds, hour, source) values (${KEYS.map((_, i) => "$" + (i + 1)).join(", ")}, $7, $8, $9, $10, $11)`,
    [...KEYS.map(k => a[k]), clean(d.scene, 50), KEYS.includes(d.slowest) ? d.slowest : "", whole(d.seconds, 3600), whole(d.hour, 23), clean(d.from, 40)]);
  const [r] = await query("select count(*)::int as total, count(*) filter (where block = $1)::int as same from fortunes", [a.block]);
  // Percentages only mean something once enough people have played.
  return { crowd: r.total >= 30 ? Math.round((r.same / r.total) * 100) : null };
}, "fortune", 40);
