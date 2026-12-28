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
create table if not exists fortunes (
  id bigint generated always as identity primary key, created_at timestamptz not null default now(),
  sting text not null, head text not null, idea text not null, control text not null, goal text not null, block text not null,
  scene text not null default '', slowest text not null default '', seconds int, hour int, source text not null default ''
);
create table if not exists events (
  id bigint generated always as identity primary key, created_at timestamptz not null default now(), kind text not null, scene text not null default '', detail text not null default ''
);
alter table signups drop constraint if exists signups_email_key;`;

export async function query(text, values) {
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
  return (await pool.query(text, values)).rows;
}
