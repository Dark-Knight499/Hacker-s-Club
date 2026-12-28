// Reads content/*.txt: one thing per line. Lines starting with # are notes.
import fs from "node:fs";
import path from "node:path";

export function readLines(name) {
  const lines = [], problems = [], seen = new Set();
  fs.readFileSync(path.join(process.cwd(), "content", name), "utf8").split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/^\s*[-*\u2022]\s+/, "").replace(/\s+/g, " ").trim(), bad = why => problems.push(`content/${name}, line ${i + 1}: ${why}`); // a pasted bullet is fine
    if (!line || line.startsWith("#")) return;
    if (line.length > 90) return bad(`${line.length} letters, please keep it under 90`);
    if (/https?:|www\.|[<>]/i.test(line)) return bad("no links or code here, only words");
    const key = line.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ""); if (seen.has(key)) return bad("this one is already in the list");
    seen.add(key); lines.push(line);
  });
  if (!lines.length) problems.push(`content/${name}: it's empty`);
  return { lines, problems };
}
