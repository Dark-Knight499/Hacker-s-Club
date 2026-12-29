// A clip's whole life: uploading > checking > waiting > working > approved > publishing > published > live.
// It can also end as declined, refused, expired or removed. Every step first claims the row, so two people
// pressing the same button, or one person pressing twice, can't do it twice. The plan is in docs/11.
import crypto from "node:crypto";
import { alone, connected, query } from "./db.mjs";
import { bucketReady, copy, get, link, look, part, put, remove } from "./bucket.mjs";
import { readMp4 } from "./mp4.mjs";
import { cleanVideo, cleanerReady, cut, tenth } from "./video.mjs";
import { commit, fingerprint, githubReady } from "./github.mjs";
import { listedScenes, readName, slug, tag, writeName } from "./clips.mjs";

export const LIMIT = { size: 25 * 1024 * 1024, length: 180, waiting: 40, storage: 2 * 1024 ** 3, sent: 3, begun: 10, netSent: 20, netBegun: 60, days: 14, lead: 60 };
const up = id => `up/${id}`, raw = id => `waiting/${id}.mp4`, ready = id => `ready/${id}.mp4`, photo = id => `ready/${id}.jpg`;
const ID = /^[0-9a-f-]{36}$/;
const site = () => process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const setUp = () => ({ database: connected(), bucket: bucketReady(), cleaner: cleanerReady(), github: githubReady() });
const usable = () => connected() && bucketReady();
export const turn = on => query("insert into settings (key, value) values ('uploads', $1) on conflict (key) do update set value = excluded.value", [on ? "on" : "off"]);
export const switchedOn = async () => (await query("select value from settings where key = 'uploads'"))[0]?.value === "on";
const COUNTS = `select count(*) filter (where state in ('checking', 'waiting', 'working') or (state = 'uploading' and created_at > now() - interval '10 minutes'))::int as waiting,
  coalesce(sum(case when state in ('checking', 'waiting', 'working') or (state = 'uploading' and created_at > now() - interval '1 hour') then size when state in ('approved', 'publishing', 'published') then size + clean_size else 0 end), 0)::float8 as bytes from uploads`;
const full = n => n.waiting >= LIMIT.waiting || n.bytes >= LIMIT.storage;
export async function isOpen() { if (!usable() || !(await switchedOn())) return false; return !full((await query(COUNTS))[0]); }

const blocked = why => query("insert into events (kind, detail) values ('upload-blocked', $1)", [why]).catch(() => {}).then(() => why);
// An internet address is only ever kept as a scramble whose key changes every day, and that goes after 24 hours too.
export const scramble = (ip, day = new Date().toISOString().slice(0, 10)) => crypto.createHmac("sha256", `${process.env.ADMIN_PASSWORD}|uploads|${day}`).update(ip).digest("hex").slice(0, 24);

// Step 1: a permit for one file. Returns the reason as a word if the answer is no.
export async function permit(d, who, ip) {
  if (!usable()) return "closed";
  const size = d.size, moment = tenth(Number(d.moment)), start = tenth(Number(d.from) || 0);
  if (!Number.isInteger(size) || size < 1000) return "file";
  if (size > LIMIT.size) return "big";
  if (!(moment >= 0 && moment <= LIMIT.length) || !(start >= 0 && start <= moment)) return "moment";
  const named = writeName({ film: d.film, scene: d.scene, by: d.by, moment }); if (named.error) return named.error;
  const id = crypto.randomUUID(), net = scramble(ip);
  const no = await alone(7001, async q => {
    if ((await q("select value from settings where key = 'uploads'"))[0]?.value !== "on") return "closed";
    if (full((await q(COUNTS))[0])) return "full";
    const [n] = await q(`select count(*) filter (where who = $1)::int as begun, count(*) filter (where who = $1 and state <> 'uploading')::int as sent,
      count(*) filter (where net = $2)::int as net_begun, count(*) filter (where net = $2 and state <> 'uploading')::int as net_sent from uploads where created_at > now() - interval '24 hours' and (who = $1 or net = $2)`, [who, net]);
    if (n.sent >= LIMIT.sent || n.begun >= LIMIT.begun) return "today";
    if (n.net_sent >= LIMIT.netSent || n.net_begun >= LIMIT.netBegun) return "crowd";
    await q("insert into uploads (id, film, scene, by_name, moment, start, size, who, net) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)", [id, named.film, named.scene, named.by, moment, start, size, who, net]);
  });
  if (no) return blocked(no);
  return { id, url: await link("PUT", up(id), { seconds: 300, headers: { "content-type": "video/mp4", "content-length": String(size) } }) };
}

// Step 2: it has arrived. Move it out of the sender's reach first, then look inside.
export async function arrived(id, who) {
  if (!ID.test(id)) return "gone";
  const [u] = await query("update uploads set state = 'checking', changed_at = now() where id = $1 and who = $2 and who <> '' and state = 'uploading' and created_at > now() - interval '20 minutes' returning *", [id, who]);
  if (!u) return (await query("select 1 from uploads where id = $1 and who = $2 and who <> '' and state = 'waiting'", [id, who])).length ? {} : "gone"; // asked twice: still a yes
  const refuse = async why => { await query("update uploads set state = 'refused', note = $2, changed_at = now() where id = $1", [id, why]); await remove(up(id), raw(id)).catch(() => {}); return blocked(why); };
  try {
    if (!(await look(up(id)))) { await query("update uploads set state = 'uploading' where id = $1", [id]); return "missing"; }
    await copy(up(id), raw(id)); await remove(up(id));
    const f = await look(raw(id)); if (!f || f.size !== u.size) return refuse("file");
    const v = await readMp4((at, n) => part(raw(id), at, n), f.size).catch(() => null);
    if (!v) return refuse("file");
    if (v.seconds > LIMIT.length + 1) return refuse("length");
    if (u.moment > v.seconds) return refuse("moment");
    try { await query("update uploads set state = 'waiting', seconds = $2, print = $3, changed_at = now() where id = $1", [id, v.seconds, f.print || null]); }
    catch (e) { if (e.code === "23505") return refuse("twice"); throw e; }
    return {};
  } catch (e) { await query("update uploads set state = 'refused', note = 'server', changed_at = now() where id = $1", [id]).catch(() => {}); await remove(up(id), raw(id)).catch(() => {}); throw e; }
}

// ---- Everything below is only called after the dashboard login was checked ----

const claim = async (id, from, to) => ID.test(id) ? (await query("update uploads set state = $3, changed_at = now() where id = $1 and state = any($2) returning *", [id, from, to]))[0] : undefined;
const settle = (id, state, note = "") => query("update uploads set state = $2, note = $3, changed_at = now() where id = $1", [id, state, note]);
const WORDS = { words: "Change the film, moment or name. Something in it can't be part of a file name.", long: "The film, moment and name are too long together. Shorten them.", moment: "The midnight second has to be inside the video, and at most a minute after the start." };

export async function approve(id, d) {
  const moment = tenth(Number(d.moment)), start = tenth(Number(d.start) || 0);
  const u = await claim(id, ["waiting"], "working"); if (!u) return;
  try {
    if (!cleanerReady()) throw new Error("The video cleaner isn't installed here. Redeploy, or run npm install.");
    if (!(moment >= 0 && moment <= u.seconds) || !(start >= 0 && start <= moment) || (start && moment - start > LIMIT.lead)) throw new Error(WORDS.moment);
    const n = writeName({ film: d.film, scene: d.scene, by: d.by, moment: cut(moment, start).moment }); if (n.error) throw new Error(WORDS[n.error]);
    const made = await cleanVideo(await get(raw(id)), moment, start);
    await put(ready(id), made.video, "video/mp4"); await put(photo(id), made.photo, "image/jpeg");
    await query("update uploads set state = 'approved', film = $2, scene = $3, by_name = $4, moment = $5, start = $6, name = $7, clean_size = $8, note = '', changed_at = now() where id = $1 and state = 'working'", [id, n.film, n.scene, n.by, moment, start, n.base, made.video.length + made.photo.length]);
  } catch (e) { console.error("approve:", e.message); await settle(id, "waiting", "Not approved: " + e.message.slice(0, 200)); }
}
export async function putBack(id) { if (await claim(id, ["approved"], "waiting")) { await query("update uploads set clean_size = 0 where id = $1", [id]); await remove(ready(id), photo(id)); } }
export async function decline(id) { if (await claim(id, ["waiting", "approved"], "declined")) await remove(raw(id), ready(id), photo(id)); }

// What's in the repo now, read the same way the site reads it.
const inRepo = files => [...files.keys()].filter(f => /\.(mp4|ya?ml)$/i.test(f)).map(f => ({ file: f, base: f.replace(/\.[^.]+$/, ""), ...(readName(f.replace(/\.[^.]+$/, "")) || { film: f }) })).filter((c, i, all) => all.findIndex(d => slug(d.base) === slug(c.base)) === i).map(c => ({ ...c, moment: c.midnight }));

export async function publish() {
  if (!githubReady()) return "token";
  const mine = await query("update uploads set state = 'publishing', changed_at = now() where id in (select id from uploads where state = 'approved' order by changed_at limit 20) and state = 'approved' returning *");
  if (!mine.length) return "none";
  let back = new Map();
  try {
    const bytes = new Map(); for (const u of mine) bytes.set(u.id, [await get(ready(u.id)), await get(photo(u.id))]);
    await commit(`Add ${mine.length === 1 ? "a scene" : mine.length + " scenes"} sent in on the site`, files => {
      back = new Map(); const add = [], here = inRepo(files); try { here.push(...listedScenes().filter(l => l.youtube).map(l => ({ base: `${l.film} - ${l.scene}`, film: l.film, scene: l.scene, moment: l.midnight }))); } catch {}
      for (const u of mine) {
        const [video, pic] = bytes.get(u.id), c = { file: `${u.name}.mp4`, base: u.name, film: u.film, scene: u.scene, moment: cut(u.moment, u.start).moment };
        if (files.get(c.file) === fingerprint(video)) continue; // an earlier try got through
        const same = here.find(h => slug(h.base) === slug(c.base)); // one scene that's there twice would stop the whole site from publishing
        if (same || tag([...here, c]).length) { back.set(u.id, "This scene is already on the site. Put it back and change the moment's name, or decline it."); continue; }
        here.push(c); add.push([`${u.name}.mp4`, video], [`${u.name}.jpg`, pic]);
      }
      return { add };
    });
  } catch (e) {
    console.error("publish:", e.message); for (const u of mine) await settle(u.id, "approved", "Not published: " + e.message.slice(0, 200));
    return "failed";
  }
  for (const u of mine) await settle(u.id, back.has(u.id) ? "approved" : "published", back.get(u.id) || "");
  return back.size === mine.length ? "none" : back.size ? "some" : "sent";
}
// Someone complained, or you changed your mind: off the site with the next deployment.
export async function takeDown(id) {
  const u = await claim(id, ["published", "live"], "removing"); if (!u) return;
  try { await commit("Remove a scene", () => ({ drop: [`${u.name}.mp4`, `${u.name}.jpg`] })); await settle(id, "removed"); await remove(raw(id), ready(id), photo(id)); }
  catch (e) { console.error("take down:", e.message); await settle(id, u.state, "Not removed: " + e.message.slice(0, 200)); return "failed"; }
}

// Runs whenever the dashboard opens and now and then when people upload. Nothing here needs a timer.
export async function sweep() {
  if (!usable()) return;
  await query("update uploads set who = '', net = '' where created_at < now() - interval '24 hours' and (who <> '' or net <> '')");
  // A server that stopped halfway leaves a step hanging. Give it back.
  await query("update uploads set state = 'waiting', note = 'The last try stopped halfway. Try again.' where state = 'working' and changed_at < now() - interval '6 minutes'");
  await query("update uploads set state = 'approved', note = 'The last try stopped halfway. Publish again.' where state = 'publishing' and changed_at < now() - interval '10 minutes'");
  await query("update uploads set state = 'live', note = 'Taking it down stopped halfway. Try again.' where state = 'removing' and changed_at < now() - interval '6 minutes'");
  await query("update uploads set state = 'refused', note = 'server' where state = 'checking' and changed_at < now() - interval '15 minutes'");
  for (const u of await query(`update uploads set state = 'expired' where state in ('waiting', 'approved') and changed_at < now() - interval '${LIMIT.days} days' returning id`)) await remove(raw(u.id), ready(u.id), photo(u.id)).catch(() => {});
  // A permit lasts 5 minutes, so after 20 nothing new can arrive under that name. Clear leftovers once.
  for (const u of await query("select id, state from uploads where not swept and created_at < now() - interval '20 minutes' and state not in ('checking') limit 50")) {
    try { await remove(up(u.id), ...(["refused", "declined"].includes(u.state) ? [raw(u.id)] : [])); await query("update uploads set swept = true, state = case when state = 'uploading' then 'expired' else state end where id = $1", [u.id]); } catch (e) { console.error("sweep:", e.message); }
  }
  // Published clips: once the real site has them, our private copies go.
  for (const u of await query("select id, name from uploads where state = 'published' limit 20")) {
    const there = async f => { try { return (await fetch(`${site()}/clips/${encodeURIComponent(f)}`, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(5000) })).ok; } catch { return false; } };
    if (await there(u.name + ".mp4") && await there(u.name + ".jpg") && await claim(u.id, ["published"], "live")) await remove(raw(u.id), ready(u.id), photo(u.id)).catch(() => {});
  }
}

export async function board() {
  await sweep().catch(e => console.error("sweep:", e.message));
  const [rows, [n], on, stops] = await Promise.all([
    query("select id, created_at, changed_at, state, film, scene, by_name, moment, start, size, seconds, clean_size, name, note from uploads where state not in ('uploading', 'checking') order by created_at desc limit 200"),
    query(COUNTS), switchedOn(),
    query("select detail as name, count(*)::int as n from events where kind = 'upload-blocked' and created_at > now() - interval '24 hours' group by 1 order by 2 desc"),
  ]);
  const see = (key, type) => link("GET", key, { seconds: 600, query: { "response-content-type": type } });
  for (const u of rows) { if (u.state === "waiting") u.video = await see(raw(u.id), "video/mp4"); if (u.state === "approved") [u.video, u.photo] = [await see(ready(u.id), "video/mp4"), await see(photo(u.id), "image/jpeg")]; }
  return { rows, on, full: full(n), stops, ...n };
}
