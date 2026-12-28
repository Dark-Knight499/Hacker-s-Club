// Puts files into the repo in one commit. The commit makes Vercel publish the site again, once.
import crypto from "node:crypto";

const API = () => process.env.GITHUB_API || "https://api.github.com"; // only the tests change this
const repo = () => process.env.GITHUB_REPO || (process.env.VERCEL_GIT_REPO_OWNER && `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`) || "Dark-Knight499/Hacker-s-Club";
const branch = () => process.env.GITHUB_BRANCH || "main";
export const githubReady = () => Boolean(process.env.GITHUB_TOKEN);

async function call(method, at, body) {
  const res = await fetch(`${API()}/repos/${repo()}/${at}`, { method, headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "hackers-club", ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  if (!res.ok) { const e = new Error(res.status === 401 ? "GitHub says the token is wrong or has expired" : res.status === 403 || res.status === 404 ? "GitHub says the token can't write to this repo" : `GitHub answered ${res.status}`); e.status = res.status; throw e; }
  return res.json();
}
const DIR = "public/clips";
export const fingerprint = b => crypto.createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex"); // how Git names a file's content

// choose(files) gets the clips that are in the repo now, as Map(name -> fingerprint), and returns
// { add: [[name, bytes]], drop: [name] }. It's asked again if someone else pushed in between.
export async function commit(message, choose) {
  const saved = new Map();
  for (let tries = 1; ; tries++) {
    const head = (await call("GET", `git/ref/heads/${branch()}`)).object.sha, base = (await call("GET", `git/commits/${head}`)).tree.sha;
    let at = base; for (const step of DIR.split("/")) at = (await call("GET", `git/trees/${at}`)).tree.find(t => t.path === step && t.type === "tree").sha;
    const files = new Map((await call("GET", `git/trees/${at}`)).tree.map(t => [t.path.normalize("NFC"), t.sha])), { add = [], drop = [] } = await choose(files), tree = [];
    for (const [name, bytes] of add) {
      if (!saved.has(name)) saved.set(name, (await call("POST", "git/blobs", { content: bytes.toString("base64"), encoding: "base64" })).sha);
      tree.push({ path: `${DIR}/${name}`, mode: "100644", type: "blob", sha: saved.get(name) });
    }
    for (const name of drop) if (files.has(name)) tree.push({ path: `${DIR}/${name}`, mode: "100644", type: "blob", sha: null });
    if (!tree.length) return head;
    const next = await call("POST", "git/commits", { message, tree: (await call("POST", "git/trees", { base_tree: base, tree })).sha, parents: [head] });
    try { await call("PATCH", `git/refs/heads/${branch()}`, { sha: next.sha, force: false }); return next.sha; }
    catch (e) { if (![409, 422].includes(e.status) || tries >= 4) throw e; }
  }
}
