// Slows down floods. Counts live in memory for a minute or so and are never saved.
// Each Vercel server counts for itself, so this is a speed bump. The wall is the Vercel Firewall rule in docs/05.
const seen = new Map();
export function tooMany(headers, what, max, seconds = 60) {
  const who = headers.get("x-real-ip") || headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown", key = `${what} ${who}`, now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k);
  let s = seen.get(key);
  if (!s || s.until < now) seen.set(key, s = { n: 0, until: now + seconds * 1000 });
  return ++s.n > max;
}
