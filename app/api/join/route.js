import { form, clean } from "../../../lib/api.mjs";
import { query } from "../../../lib/db.mjs";

export const POST = form(async d => {
  const id = clean(d.id, 40);
  if (id.length < 16) return "id";

  if (d.step === 2) {
    // Only fills blanks, so nobody can overwrite someone else's details.
    const v = [id, clean(d.place, 150), clean(d.field, 100), clean(d.year, 30), clean(d.phone, 20), clean(d.linkedin, 250), clean(d.help, 80)];
    const set = ["place", "field", "year", "phone", "linkedin", "volunteer"].map((c, i) => `${c} = case when ${c} = '' then $${i + 2} else ${c} end`).join(", ");
    const rows = await query(`update signups set ${set} where id = $1 returning id`, v);
    return rows.length ? null : "unknown";
  }

  const email = clean(d.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "email";
  // Each visit gets its own row, so typing someone else's email can't touch or lock their signup.
  await query("insert into signups (id, email, doing, source) values ($1, $2, $3, $4) on conflict (id) do update set email = excluded.email, doing = excluded.doing", [id, email, clean(d.doing, 40), clean(d.from, 40)]);
}, "join", 60);
