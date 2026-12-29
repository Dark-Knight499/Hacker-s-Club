// One place that talks to the database. The tables are made the first time they're needed.
import pg from "pg";
import { parseIntoClientConfig } from "pg-connection-string";
import { attachDatabasePool } from "@vercel/functions";
import { getIntegrationToken } from "@vercel/integrations";

let pool, ready;
export const connected = () => Boolean(process.env.DATABASE_URL);

const TABLES = `
create table if not exists signups (
  id text primary key, created_at timestamptz not null default now(), email text not null,
  doing text not null default '', place text not null default '', field text not null default '', year text not null default '',
  phone text not null default '', linkedin text not null default '', volunteer text not null default '', source text not null default ''
);
create table if not exists requests (
  id bigint generated always as identity primary key, created_at timestamptz not null default now(), film text not null, scene text not null
);
create table if not exists events (
  id bigint generated always as identity primary key, created_at timestamptz not null default now(), kind text not null, scene text not null default '', detail text not null default ''
);
create table if not exists uploads (
  id text primary key, created_at timestamptz not null default now(), changed_at timestamptz not null default now(), state text not null default 'uploading',
  film text not null, scene text not null, by_name text not null default '', moment double precision not null, start double precision not null default 0,
  size int not null, seconds double precision, print text, clean_size int not null default 0, name text not null default '', note text not null default '',
  who text not null default '', net text not null default '', swept boolean not null default false
);
create unique index if not exists uploads_print on uploads (print) where state not in ('refused', 'expired', 'removed');
create table if not exists links (
  id bigint generated always as identity primary key, created_at timestamptz not null default now(), changed_at timestamptz not null default now(), state text not null default 'waiting',
  youtube text not null, film text not null, scene text not null, by_name text not null default '', start double precision not null default 0, moment double precision not null, finish double precision
);
create table if not exists settings (key text primary key, value text not null);
alter table signups drop constraint if exists signups_email_key;`;

async function open() {
  if (!pool) {
    const config = parseIntoClientConfig(process.env.DATABASE_URL);
    // Online, always encrypt and check that it really is our database.
    if (process.env.VERCEL) config.ssl = true;
    // Some Vercel databases use a short-lived token instead of a password.
    pool = new pg.Pool({ ...config, ...(config.password ? {} : { password: () => getIntegrationToken("neon") }), max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 });
    pool.on("error", e => console.error("database:", e.message));
    if (process.env.VERCEL) attachDatabasePool(pool);
  }
  // Two visitors can both be first. The loser's "already exists" is fine.
  ready ||= pool.query(TABLES).catch(e => { if (!["23505", "42P07", "42710"].includes(e.code)) { ready = null; throw e; } });
  await ready;
  return pool;
}
export const query = async (text, values) => (await (await open()).query(text, values)).rows;
// Everything in "work" happens together or not at all, and one at a time for the same lock number.
export async function alone(lock, work) {
  const c = await (await open()).connect(); let bad;
  try { await c.query("begin"); await c.query("select pg_advisory_xact_lock($1)", [lock]); const out = await work(async (t, v) => (await c.query(t, v)).rows); await c.query("commit"); return out; }
  catch (e) { bad = e; await c.query("rollback").catch(() => {}); throw e; } finally { c.release(bad); }
}
