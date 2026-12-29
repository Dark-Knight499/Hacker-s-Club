// Scenes people add with a YouTube link. The link and three times are all we keep, so nothing has to be uploaded.
// waiting > live, or declined. Someone from the club watches each one first. Live ones appear without a new deployment.
import { alone, connected, query } from "./db.mjs";
import { clean } from "./api.mjs";
import { seconds } from "./clips.mjs";

export const MAX = { waiting: 200, at: 6 * 3600, lead: 180, live: 100 };
const tenth = n => Math.round(n * 10) / 10;

// Any way people copy a YouTube link -> its 11 characters.
export function videoId(link) {
  const s = String(link || "").trim(); if (/^[\w-]{11}$/.test(s)) return s;
  let u; try { u = new URL(/^https?:/i.test(s) ? s : "https://" + s); } catch { return ""; }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  const id = host === "youtu.be" ? u.pathname.split("/")[1] : ["youtube.com", "youtube-nocookie.com"].includes(host) ? u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/]+)/) || [])[1] : "";
  return /^[\w-]{11}$/.test(id || "") ? id : "";
}

// Checks what someone typed. Returns a word that says what's wrong, or the clean scene.
export function read(d) {
  const youtube = videoId(d.youtube), film = clean(d.film, 61), scene = clean(d.scene, 81), by = clean(d.by, 41);
  const from = tenth(seconds(d.from === "" || d.from == null ? 0 : d.from)), moment = tenth(seconds(d.moment)), end = d.end === "" || d.end == null ? null : tenth(seconds(d.end));
  if (!youtube) return "link";
  if (!film || !scene) return "empty";
  if (film.length > 60 || scene.length > 80 || by.length > 40) return "long";
  if (!(from >= 0 && moment >= from && moment <= MAX.at) || moment - from > MAX.lead) return "moment";
  if (end !== null && !(end > moment && end - moment <= 600)) return "end";
  return { youtube, film, scene, by, from, moment, end };
}

export async function send(d) {
  const s = read(d); if (typeof s === "string") return s;
  return await alone(7002, async q => {
    if ((await q("select count(*)::int as n from links where state = 'waiting'"))[0].n >= MAX.waiting) return "full";
    if ((await q("select 1 from links where youtube = $1 and abs(moment - $2) < 2 and state in ('waiting', 'live')", [s.youtube, s.moment])).length) return "twice";
    await q("insert into links (youtube, film, scene, by_name, start, moment, finish) values ($1, $2, $3, $4, $5, $6, $7)", [s.youtube, s.film, s.scene, s.by, s.from, s.moment, s.end]);
  }) || {};
}

// In the shape the New Year page uses.
export async function live() {
  if (!connected()) return [];
  return (await query(`select * from links where state = 'live' order by changed_at desc limit ${MAX.live}`)).map(l => ({ id: `yt-${l.id}`, film: l.film, scene: l.scene, moment: l.moment, from: l.start || undefined, end: l.finish || undefined, by: l.by_name || undefined, youtube: l.youtube, thumb: `https://i.ytimg.com/vi/${l.youtube}/maxresdefault.jpg` }));
}

// Only called after the dashboard login was checked.
export const board = () => query("select * from links where state in ('waiting', 'live') order by state desc, created_at desc limit 300");
export const decide = (id, state) => /^\d{1,12}$/.test(id) && ["live", "declined"].includes(state) ? query("update links set state = $2, changed_at = now() where id = $1 and state in ('waiting', 'live')", [id, state]) : [];
