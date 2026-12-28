import { form, clean } from "../../../lib/api.mjs";
import { query } from "../../../lib/db.mjs";

export const POST = form(async d => {
  const film = clean(d.film, 100), scene = clean(d.scene, 300);
  if (!film || !scene) return "empty";
  await query("insert into requests (film, scene) values ($1, $2)", [film, scene]);
}, "request", 10);
