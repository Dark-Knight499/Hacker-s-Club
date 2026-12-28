// Reads public/clips. Every clip is two files with the same name: name.mp4 and name.yaml.
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

const DIR = path.join(process.cwd(), "public", "clips");
const MAX = 25 * 1024 * 1024;

// "12.5" or "1:11.6" -> seconds
function seconds(v) {
  if (typeof v === "number") return v;
  const m = typeof v === "string" && v.trim().match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
  return m ? (Number(m[1]) || 0) * 60 + Number(m[2]) : NaN;
}

export function readClips() {
  const files = fs.readdirSync(DIR).filter(f => !f.startsWith(".") && f !== "README.md"), problems = [], clips = [];
  const names = [...new Set(files.map(f => f.replace(/\.[^.]+$/, "")))].sort();
  for (const id of names) {
    const has = ext => files.includes(`${id}.${ext}`), bad = why => problems.push(`${id}: ${why}`);
    if (!/^[a-z0-9-]{2,50}$/.test(id)) { bad("use small letters, numbers and dashes in the file name, like om-shanti-om"); continue; }
    if (!has("yaml")) { bad(`add ${id}.yaml next to it`); continue; }
    let y;
    try { y = parse(fs.readFileSync(path.join(DIR, `${id}.yaml`), "utf8")) || {}; } catch (e) { bad(`${id}.yaml has a typo (${String(e.message).split("\n")[0]}). If a name has a colon, put it in "quotes"`); continue; }
    const text = (k, max, need) => {
      if (y[k] === undefined || y[k] === null) { if (need) bad(`${id}.yaml needs a line starting with "${k}:"`); return; }
      const v = String(y[k]).trim(); if (typeof y[k] === "object" || !v || v.length > max) bad(`"${k}" should be up to ${max} letters`); return v;
    };
    const time = (k, need) => {
      if (y[k] === undefined || y[k] === null) { if (need) bad(`${id}.yaml needs a line starting with "${k}:"`); return; }
      const n = seconds(y[k]); if (!(n >= 0 && n <= 600)) bad(`"${k}" should be a time in the video, like 12.5 or 1:11.6`); return n;
    };
    const c = { id, film: text("film", 60, true), scene: text("scene", 80, true), moment: time("midnight", true), from: time("start"), by: text("by", 40) };
    if (c.from > c.moment) bad('"start" should come before "midnight"');
    if (y.youtube !== undefined) { if (!/^[\w-]{11}$/.test(y.youtube)) bad('"youtube" should be the 11 characters after v= in the link'); c.youtube = String(y.youtube); }
    else if (!has("mp4")) bad(`add ${id}.mp4 next to it`);
    else { if (fs.statSync(path.join(DIR, `${id}.mp4`)).size > MAX) bad("the video is over 25 MB, please cut it shorter"); c.file = `/clips/${id}.mp4`; }
    if (has("jpg")) c.thumb = `/clips/${id}.jpg`;
    clips.push({ order: Number(y.order) || 1000, c });
  }
  clips.sort((a, b) => a.order - b.order || String(a.c.film).localeCompare(String(b.c.film)));
  return { clips: clips.map(x => x.c), problems };
}
