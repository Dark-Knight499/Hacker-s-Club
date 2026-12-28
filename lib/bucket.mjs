// The private bucket where uploads wait. Any S3 storage works, ours is Neon Object Storage.
import { AwsV4Signer } from "aws4fetch";

const env = () => ({ endpoint: (process.env.UPLOADS_ENDPOINT || "").replace(/\/+$/, ""), region: process.env.UPLOADS_REGION || "us-east-1", bucket: process.env.UPLOADS_BUCKET || "uploads", key: process.env.UPLOADS_KEY, secret: process.env.UPLOADS_SECRET });
export const bucketReady = () => { const e = env(); return Boolean(e.endpoint && e.key && e.secret); };

// A link that allows one thing, to one file, for a short time. Every header given is signed too,
// so a permit for 4 MB can't be used to send 400.
export async function link(method, key, { seconds = 300, headers = {}, query = {} } = {}) {
  const e = env(), url = new URL(`${e.endpoint}/${e.bucket}/${key}`);
  for (const [k, v] of Object.entries({ ...query, "X-Amz-Expires": seconds })) url.searchParams.set(k, v);
  const signed = await new AwsV4Signer({ method, url: url.href, headers, accessKeyId: e.key, secretAccessKey: e.secret, service: "s3", region: e.region, signQuery: true, allHeaders: true }).sign();
  return signed.url.href;
}
async function ask(method, key, { headers = {}, body, ok404 } = {}) {
  const res = await fetch(await link(method, key, { headers }), { method, headers, body, signal: AbortSignal.timeout(120000) });
  if (ok404 && res.status === 404) return null;
  if (!res.ok) throw new Error(`bucket ${method} ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res;
}
export async function look(key) {
  const res = await ask("HEAD", key, { ok404: true });
  return res && { size: Number(res.headers.get("content-length")), print: (res.headers.get("etag") || "").replace(/"/g, "") };
}
export const part = async (key, from, length) => Buffer.from(await (await ask("GET", key, { headers: { range: `bytes=${from}-${from + length - 1}` } })).arrayBuffer());
export const get = async key => Buffer.from(await (await ask("GET", key)).arrayBuffer());
export const put = async (key, body, type) => { await ask("PUT", key, { headers: { "content-type": type }, body }); };
export const copy = async (from, to) => {
  const text = await (await ask("PUT", to, { headers: { "x-amz-copy-source": `/${env().bucket}/${from}` } })).text();
  if (text.includes("<Error>")) throw new Error("bucket copy: " + text.slice(0, 200)); // S3 can fail a copy with a 200
};
export const remove = async (...keys) => { for (const k of keys) await ask("DELETE", k, { ok404: true }); };
