// Starts the built site with a throwaway database. Run "npm run build" first.
import { spawn } from "node:child_process";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

export async function start(env = {}) {
  const port = 4300 + Math.floor(Math.random() * 500), db = await PGlite.create(), sock = new PGLiteSocketServer({ db, port: port + 1000, host: "127.0.0.1", maxConnections: 20 });
  await sock.start();
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...process.env, DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${port + 1000}/postgres?sslmode=disable`, ADMIN_PASSWORD: "a-test-password", INSECURE_COOKIE: "1", ...env }, stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((ok, no) => { next.stdout.on("data", d => String(d).includes("Ready") && ok()); next.on("exit", () => no(new Error("next stopped. Did you run npm run build?"))); });
  return { url: `http://localhost:${port}`, db, stop: async () => { next.kill(); await sock.stop(); await db.close(); } };
}
if (process.argv[2] === "serve") { const s = await start(); console.log("READY " + s.url); process.on("SIGTERM", async () => { await s.stop(); process.exit(0); }); }
