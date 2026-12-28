// Makes the copy that goes live: cut around midnight, 720p, no hidden details, plus a picture for the card.
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { readMp4 } from "./mp4.mjs";

const BEFORE = 15, AFTER = 10;
const TOOL = path.join(process.cwd(), "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
export const cleanerReady = () => existsSync(TOOL);

// The video came from a stranger. So ffmpeg gets no secrets, no internet, a time limit, and may only open ordinary MP4 formats.
const run = (args, dir) => new Promise((ok, no) => {
  const p = spawn(TOOL, ["-hide_banner", "-nostdin", "-loglevel", "error", "-y", ...args], { cwd: dir, env: {}, stdio: ["ignore", "ignore", "pipe"] });
  let said = ""; const stop = setTimeout(() => { said = "it took too long"; p.kill("SIGKILL"); }, 150000);
  p.stderr.on("data", d => { if (said.length < 400) said += d; });
  p.on("error", e => { clearTimeout(stop); no(e); });
  p.on("close", code => { clearTimeout(stop); code === 0 ? ok() : no(new Error(said.trim().split("\n")[0].slice(0, 200) || "ffmpeg stopped")); });
});
const SAFE = ["-protocol_whitelist", "file", "-format_whitelist", "mov", "-codec_whitelist", "h264,hevc,av1,libdav1d,vp9,mpeg4,aac,mp3,mp3float,ac3,eac3,opus,alac", "-f", "mov"];

export const tenth = n => Math.round(n * 10) / 10;
// start is optional. Without one, the scene begins up to 15 seconds before midnight.
export function cut(moment, start) { const from = tenth(start > 0 ? start : Math.max(0, moment - BEFORE)); return { from, moment: tenth(moment - from), length: tenth(moment - from + AFTER) }; }

export async function cleanVideo(bytes, moment, start) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "scene-")), c = cut(moment, start);
  try {
    await fs.writeFile(path.join(dir, "in.mp4"), bytes);
    await run([...SAFE, "-ss", String(c.from), "-t", String(c.length), "-i", "in.mp4", "-map", "0:v:0", "-map", "0:a:0?", "-map_metadata", "-1", "-map_chapters", "-1", "-sn", "-dn",
      "-vf", "scale='if(gte(iw,ih),min(1280,iw),min(720,iw))':'if(gte(iw,ih),min(720,ih),min(1280,ih))':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,format=yuv420p", "-fpsmax", "30",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-maxrate", "1500k", "-bufsize", "3000k", "-c:a", "aac", "-b:a", "128k", "-ac", "2", "-ar", "48000", "-fflags", "+bitexact", "-movflags", "+faststart", "out.mp4"], dir);
    const video = await fs.readFile(path.join(dir, "out.mp4")), about = await readMp4(async (a, n) => video.subarray(a, a + n), video.length);
    if (!about || about.seconds < c.moment - .3) throw new Error("the video ends before its midnight second");
    // The very last frame can be a hair before the end, so step back a little if midnight is right there.
    await run(["-ss", String(Math.max(0, Math.min(c.moment, about.seconds - .2))), "-i", "out.mp4", "-frames:v", "1", "-vf", "scale=640:-2", "-q:v", "6", "-map_metadata", "-1", "-fflags", "+bitexact", "out.jpg"], dir);
    return { video, photo: await fs.readFile(path.join(dir, "out.jpg")), moment: c.moment };
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
}
