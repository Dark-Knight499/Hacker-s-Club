// Reads the table of contents of an MP4 without decoding any of it: is it real, how long is it, is there a picture?
const HEAD = 65536, MOOV = 6 * 1024 * 1024;

function* boxes(b, from, to) {
  while (from + 8 <= to) {
    let size = b.readUInt32BE(from), head = 8;
    if (size === 1) { if (from + 16 > to) return; size = Number(b.readBigUInt64BE(from + 8)); head = 16; }
    if (size === 0) size = to - from;
    if (size < head || from + size > to) return;
    yield { type: b.toString("latin1", from + 4, from + 8), from: from + head, to: from + size };
    from += size;
  }
}
const find = (b, box, ...path) => path.reduce((at, type) => at && [...boxes(b, at.from, at.to)].find(x => x.type === type), box);

// read(from, length) gives back bytes. Returns null when it isn't a video we can use.
export async function readMp4(read, size) {
  const first = await read(0, Math.min(HEAD, size)), bytes = async (at, n) => at + n <= first.length ? first.subarray(at, at + n) : read(at, n);
  if (first.length < 16 || first.toString("latin1", 4, 8) !== "ftyp") return null;
  let at = 0, moov = null, media = false;
  for (let i = 0; i < 60 && at + 8 <= size; i++) {
    const h = await bytes(at, Math.min(16, size - at)); let n = h.readUInt32BE(0); const type = h.toString("latin1", 4, 8);
    if (n === 1) { if (h.length < 16) return null; n = Number(h.readBigUInt64BE(8)); }
    if (n === 0) n = size - at;
    if (n < 8 || at + n > size) return null; // cut off halfway, or nonsense
    if (type === "moov") { if (n > MOOV) return null; moov = await bytes(at, n); }
    if (type === "mdat") media = true;
    if (moov && media) break;
    at += n;
  }
  if (!moov || !media) return null;
  const all = { from: 8, to: moov.length }, top = [...boxes(moov, all.from, all.to)], mvhd = top.find(x => x.type === "mvhd");
  if (!mvhd || mvhd.to - mvhd.from < 32) return null;
  const v1 = moov[mvhd.from] === 1, scale = moov.readUInt32BE(mvhd.from + (v1 ? 20 : 12)), long = v1 ? Number(moov.readBigUInt64BE(mvhd.from + 24)) : moov.readUInt32BE(mvhd.from + 16);
  const video = top.filter(x => x.type === "trak").some(t => { const h = find(moov, t, "mdia", "hdlr"); return h && moov.toString("latin1", h.from + 8, h.from + 12) === "vide"; });
  if (!video || !scale) return null;
  const seconds = long / scale;
  return seconds > 0 && Number.isFinite(seconds) ? { seconds } : null;
}
