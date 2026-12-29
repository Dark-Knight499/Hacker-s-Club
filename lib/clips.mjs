// Reads public/clips. One video is one clip, and its name says everything:
//   Om Shanti Om - Picture abhi baaki hai - 12.5.mp4
//   (film)         (moment, optional)       (second that hits midnight)
// Capitals, extra spaces and underscores don't matter. Two optional extras:
//   "5 to 12.5" starts playing at second 5, and a last " - Asha" credits whoever added it.
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const DIR = path.join(process.cwd(), "public", "clips"), MAX = 25 * 1024 * 1024;
const PREVIEWS = path.join(process.cwd(), "public", "previews");
const LIKE = "Name it like this: Om Shanti Om - Picture abhi baaki hai - 12.5.mp4";
const KIND = { mp4: "mp4", yaml: "yaml", yml: "yaml", jpg: "jpg", jpeg: "jpg" };
// The first bytes of a real file of each kind, so nothing can hide behind a renamed file.
const REAL = { mp4: b => b.toString("latin1", 4, 8) === "ftyp", jpg: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff };

export const slug = s => String(s).normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f'’]/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 50);
// "12.5", "12,5", "12.5s", "1:11.6", "1m 11.6s", "at 12.5" -> seconds
export function seconds(v) {
  const m = String(v).trim().toLowerCase().replace(",", ".").match(/^(?:at |@ ?|midnight )?(?:(\d+) ?(?:m|min|:) ?)?(\d+(?:\.\d+)?) ?(?:s|sec|seconds)?$/);
  return m ? (Number(m[1]) || 0) * 60 + Number(m[2]) : NaN;
}
// om shanti om -> Om Shanti Om. Names that already use both cases are left alone.
const nice = (s, every) => s !== s.toLowerCase() && s !== s.toUpperCase() ? s : every ? s.toLowerCase().replace(/(^|\s)\p{L}/gu, c => c.toUpperCase()) : s.toLowerCase().replace(/^\p{L}/u, c => c.toUpperCase());

export function readName(base) {
  let parts = base.replace(/_/g, " ").split(/\s+[-–—]+\s+/);
  if (parts.length < 2) parts = base.replace(/_/g, " ").split(/[-–—]+/); // no spaces around the dashes
  parts = parts.map(p => p.replace(/\s+/g, " ").trim()).filter(Boolean);
  for (let i = parts.length - 1; i > 0; i--) {
    const [a, b] = parts[i].split(/ to /i).map(seconds), at = b === undefined ? a : b;
    if (Number.isNaN(a) || Number.isNaN(at)) continue;
    return { film: nice(parts[0], true), scene: nice(parts.slice(1, i).join(" - ")), midnight: at, start: b === undefined ? undefined : a, by: parts.slice(i + 1).join(" ") || undefined };
  }
  return null;
}

// The other way round: details -> file name. Says what's wrong instead of making a name that readName would misread,
// because one bad name stops the whole site from publishing.
const plain = t => String(t ?? "").normalize("NFC").replace(/[<>:"/\\|?*]/g, " ").replace(/[\p{C}\u2028\u2029]/gu, "").replace(/_/g, " ").replace(/\s+[-\u2013\u2014]+(?=\s|$)/g, " ").replace(/\s+/g, " ").trim().replace(/^[.\-\u2013\u2014 ]+|[-\u2013\u2014 ]+$/g, "");
export function writeName({ film, scene, by, moment }) {
  const f = plain(film), s = plain(scene), b = plain(by), base = `${f} - ${s} - ${moment}${b ? " - " + b : ""}`, back = readName(base), same = (x, y) => String(x || "").toLowerCase() === String(y || "").toLowerCase();
  if (!slug(f) || !slug(s)) return { error: "words" };
  if (f.length > 60 || s.length > 80 || b.length > 40 || Buffer.byteLength(base) > 200) return { error: "long" };
  if (!back || !same(back.film, f) || !same(back.scene, s) || !same(back.by, b) || back.midnight !== moment || back.start !== undefined) return { error: "words" };
  return { film: f, scene: s, by: b, base };
}

// Gives every clip its link name. Two scenes from one film get the moment added. Returns the ones that still clash.
export function tag(clips) {
  for (const c of clips) c.id = slug(c.film);
  const same = clips.filter(c => clips.filter(d => d.id === c.id).length > 1); for (const c of same) c.id = slug(`${c.film} ${c.scene || c.moment}`);
  return clips.filter(c => clips.find(d => d.id === c.id) !== c);
}

export const listedScenes = () => { const f = path.join(process.cwd(), "content", "scenes.yaml"); return fs.existsSync(f) ? (parse(fs.readFileSync(f, "utf8")) || []).map(o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k.toLowerCase().trim(), v]))) : []; };

export function readClips() {
  const problems = [], clips = [], groups = new Map();
  for (const file of fs.readdirSync(DIR).sort()) {
    if (file.startsWith(".") || /^(readme\.md|thumbs\.db|desktop\.ini)$/i.test(file)) continue;
    const at = path.join(DIR, file), dot = file.lastIndexOf("."), kind = KIND[file.slice(dot + 1).toLowerCase()];
    if (dot < 1 || !kind || !fs.lstatSync(at).isFile()) { problems.push(`${file}: only MP4 videos can go here${/\.(mov|mkv|avi|webm|m4v)$/i.test(file) ? ". Save it as MP4 first" : ""}`); continue; }
    if (REAL[kind]) { const b = Buffer.alloc(12), fd = fs.openSync(at, "r"); fs.readSync(fd, b, 0, 12, 0); fs.closeSync(fd); if (!REAL[kind](b)) { problems.push(`${file}: this isn't really ${kind === "mp4" ? "an MP4 video" : "a JPG photo"}, only the name says so`); continue; } }
    const base = file.slice(0, dot).trim(), key = slug(base), g = groups.get(key) || { base };
    if (g[kind]) problems.push(`${file}: there are two of these, keep one`);
    g[kind] = file; if (kind === "mp4") g.base = base; groups.set(key, g);
  }
  // content/scenes.yaml: every scene, its row, and a YouTube link. If its video is in public/clips, that plays. If not, YouTube does.
  let listed = []; try { listed = listedScenes(); } catch (e) { problems.push(`content/scenes.yaml: has a typo (${String(e.message).split("\n")[0]}). If a name has a colon, put it in "quotes"`); }
  for (const l of listed) {
    const key = c => slug(`${c?.film} ${c?.scene}`), g = [...groups.values()].find(g => g.mp4 && key(readName(g.base)) === key(l));
    if (g) g.y = { film: l.film, scene: l.scene, genre: l.genre, feature: l.feature };
    else if (l.youtube) groups.set("listed " + groups.size, { base: `${l.film}, ${l.scene}`, y: l });
    else problems.push(`content/scenes.yaml, ${l.film}: needs a video in public/clips or a youtube link`);
  }
  for (const g of groups.values()) {
    const name = g.mp4 || g.yaml || g.jpg || `content/scenes.yaml, ${g.base}`, bad = why => problems.push(`${name}: ${why}`);
    if (!g.mp4 && !g.yaml && !g.y) { bad("this photo has no video with the same name"); continue; }
    let y = g.y || {};
    // Only needed for YouTube clips, or a film whose name has a character that file names can't hold.
    if (g.yaml) { try { y = Object.fromEntries(Object.entries(parse(fs.readFileSync(path.join(DIR, g.yaml), "utf8")) || {}).map(([k, v]) => [k.toLowerCase().trim(), v])); } catch (e) { bad(`has a typo (${String(e.message).split("\n")[0]}). If a name has a colon, put it in "quotes"`); continue; } }
    const said = { ...(readName(g.base) || {}) };
    for (const k of ["film", "scene", "midnight", "start", "end", "by", "genre"]) if (y[k] !== undefined && y[k] !== null) said[k] = ["midnight", "start", "end"].includes(k) ? seconds(y[k]) : typeof y[k] === "object" ? "" : String(y[k]).trim();
    if (!said.film || said.midnight === undefined) { bad(`the name should say the film and the second that hits midnight. ${LIKE}`); continue; }
    const c = { id: slug(said.film), film: said.film, scene: said.scene || "", moment: said.midnight, from: said.start, end: said.end, by: said.by, genre: said.genre || undefined, feature: Number(y.feature) || undefined };
    for (const [k, max] of [["film", 60], ["scene", 80], ["by", 40], ["genre", 30]]) if (c[k] && c[k].length > max) bad(`"${c[k].slice(0, 20)}..." is too long, keep it under ${max} letters`);
    if (!(c.moment >= 0 && c.moment <= 600)) bad("the midnight second should be a time in the video, like 12.5 or 1m11.6");
    if (c.from !== undefined && !(c.from <= c.moment)) bad("it has to start before midnight, like 5 to 12.5");
    if (c.end !== undefined && !(c.end > c.moment)) bad("the end has to come after midnight");
    if (y.youtube !== undefined) { if (!/^[\w-]{11}$/.test(y.youtube)) bad('"youtube" should be the 11 characters after v= in the link'); c.youtube = String(y.youtube); c.thumb = `https://i.ytimg.com/vi/${c.youtube}/maxresdefault.jpg`; }
    else if (!g.mp4) { bad("there's no video with this name"); continue; }
    else { if (fs.statSync(path.join(DIR, g.mp4)).size > MAX) bad("the video is over 25 MB, please cut it shorter"); c.file = "/clips/" + encodeURIComponent(g.mp4); }
    if (g.jpg) c.thumb = "/clips/" + encodeURIComponent(g.jpg);
    clips.push(c);
  }
  // Shortest wait first.
  clips.sort((a, b) => (a.moment - (a.from || 0)) - (b.moment - (b.from || 0)) || a.film.localeCompare(b.film));
  for (const c of tag(clips)) problems.push(`${c.film}: this scene is here twice`);
  // A sharp photo and a few silent seconds for the card, named after the scene's link: public/previews/rocky.jpg and rocky.mp4
  const have = new Set(fs.existsSync(PREVIEWS) ? fs.readdirSync(PREVIEWS) : []);
  for (const c of clips) { if (have.has(c.id + ".jpg")) c.thumb = `/previews/${c.id}.jpg`; if (have.has(c.id + ".mp4")) c.loop = `/previews/${c.id}.mp4`; if (have.has(c.id + "-tall.mp4")) c.tall = `/previews/${c.id}-tall.mp4`; if (have.has(c.id + "-big.mp4")) c.show = `/previews/${c.id}-big.mp4`; }
  return { clips, problems };
}
