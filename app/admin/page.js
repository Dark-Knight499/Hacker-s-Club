import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { allowed, enter, leave, strong } from "../../lib/admin.mjs";
import { connected, query } from "../../lib/db.mjs";
import { setUp } from "../../lib/uploads.mjs";
import { board, decide } from "../../lib/links.mjs";
import "./admin.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hackers Club dashboard", robots: { index: false } };

async function login(data) { "use server"; redirect((await enter(data.get("password"))) ? "/admin" : "/admin?wrong=1"); }
async function answer(data) { "use server"; if (!(await allowed())) redirect("/admin"); await decide(String(data.get("id")), String(data.get("state"))); revalidatePath("/admin"); }
async function logout() { "use server"; await leave(); redirect("/admin"); }

const when = d => new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const FORMS = { f1: "Signup, first screen", f2: "Signup, second screen", "ask-form": "Scene request", f: "Add a scene" };
const Shell = ({ children }) => <main className="adm">{children}</main>;

function Split({ title, rows }) {
  const top = Math.max(1, ...rows.map(r => r.n));
  return <div><h2>{title}</h2>{rows.length ? rows.map(r => <div className="bar" key={r.name}><i style={{ width: `${(r.n / top) * 100}%` }} /><span>{r.name}</span><span><b>{r.n}</b></span></div>) : <p>Nothing yet</p>}</div>;
}

export default async function Admin({ searchParams }) {
  if (!strong()) return <Shell><h1>Set a password first</h1><p>In Vercel, open Settings, then Environment Variables. Add <code>ADMIN_PASSWORD</code> with at least 12 characters, then redeploy.</p></Shell>;
  if (!(await allowed())) {
    const { wrong } = await searchParams;
    return <Shell><h1>Dashboard</h1><form className="in" action={login}><label htmlFor="password"><b>Password</b></label><input id="password" name="password" type="password" autoComplete="current-password" required autoFocus /><button>Open</button>{wrong && <p role="alert"><b>That isn&apos;t it. Try again. After 10 tries you have to wait 10 minutes.</b></p>}</form></Shell>;
  }
  if (!connected()) return <Shell><h1>Connect the database</h1><p>In Vercel, open Storage, create a Neon database, connect it to this project, then redeploy.</p></Shell>;

  const by = col => query(`select ${col} as name, count(distinct email)::int as n from signups where ${col} <> '' group by 1 order by 2 desc, 1 limit 10`);
  const day = "(created_at at time zone 'Asia/Kolkata')::date", today = "(now() at time zone 'Asia/Kolkata')::date";
  const [[t], days, doing, place, field, year, source, people, asks, acts, [up], links] = await Promise.all([
    query(`select count(distinct email)::int as total, count(distinct email) filter (where ${day} > ${today} - 7)::int as week, count(distinct email) filter (where ${day} = ${today})::int as today, count(distinct email) filter (where volunteer <> '')::int as vol, (count(distinct email) - count(distinct email) filter (where phone <> ''))::int as nophone from signups`),
    query(`select to_char(d, 'FMDD') as d, to_char(d, 'YYYY-MM-DD') as k, (select count(*)::int from signups where ${day} = d::date) as n from generate_series(${today} - 13, ${today}, interval '1 day') d order by 2`),
    by("doing"), by("place"), by("field"), by("year"), by("source"),
    query("select *, count(*) over (partition by email)::int as times from signups order by created_at desc limit 500"),
    query("select * from requests order by created_at desc limit 200"),
    query("select kind, scene, detail, count(*)::int as n from events group by 1, 2, 3 order by 4 desc"),
    query("select count(*)::int as n from uploads where state = 'waiting'"),
    board(),
  ]);
  const high = Math.max(1, ...days.map(d => d.n)), vols = people.filter(p => p.volunteer);
  const acted = (kind, by) => Object.entries(acts.filter(a => a.kind === kind && a[by]).reduce((m, a) => ({ ...m, [a[by]]: (m[a[by]] || 0) + a.n }), {})).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);
  const used = (kind, page) => acts.filter(a => a.kind === kind && a.scene === page).map(a => ({ name: a.detail, n: a.n }));
  const sum = kind => acts.filter(a => a.kind === kind).reduce((s, a) => s + a.n, 0);
  return (
    <Shell>
      <div className="top"><h1>Who&apos;s in</h1><div className="btns">{setUp().bucket && <a className="btn" href="/admin/scenes">Scenes to approve{up.n > 0 && ` (${up.n})`}</a>}<a className="btn" href="/admin/export">Download CSV</a><form action={logout}><button>Log out</button></form></div></div>
      <div className="nums"><div><b>{t.total}</b>total</div><div><b>{t.week}</b>last 7 days</div><div><b>{t.today}</b>today</div><div><b>{t.vol}</b>volunteers</div><div><b>{t.nophone}</b>left before screen 2</div></div>
      <h2 id="links">YouTube scenes{links.some(l => l.state === "waiting") && ` (${links.filter(l => l.state === "waiting").length} waiting)`}</h2>
      {links.length ? <div className="scroll"><table><thead><tr><th>Scene</th><th>Times</th><th>Added by</th><th>Status</th><th></th></tr></thead><tbody>{links.map(l => <tr key={l.id}><td className="w"><b>{l.film}</b><br />{l.scene}</td><td>{l.start}s to {l.moment}s{l.finish ? `, ends ${l.finish}s` : ""}</td><td>{l.by_name}</td><td>{l.state === "live" ? "On the site" : "Waiting"}</td><td><div className="btns"><a className="btn" target="_blank" rel="noopener" href={`/new-year?${new URLSearchParams({ yt: l.youtube, film: l.film, moment: l.scene, from: l.start, at: l.moment, ...(l.finish ? { end: l.finish } : {}) })}`}>Watch it</a><form action={answer}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="state" value={l.state === "live" ? "declined" : "live"} /><button>{l.state === "live" ? "Take it down" : "Put it live"}</button></form>{l.state === "waiting" && <form action={answer}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="state" value="declined" /><button>No</button></form>}</div></td></tr>)}</tbody></table></div> : <p>Nobody has sent one yet. They come from the Add your scene page, and appear on the site within a minute after you put them live.</p>}
      <h2>Last 14 days</h2>
      <div className="days">{days.map(d => <div key={d.k} title={`${d.k}: ${d.n}`}><span>{d.n || ""}</span><i style={{ height: `${(d.n / high) * 120}px` }} /><span>{d.d}</span></div>)}</div>
      <h2>Volunteers to message</h2>
      {vols.length ? <div className="scroll"><table><thead><tr><th>Wants to help with</th><th>WhatsApp</th><th>Email</th><th>From</th><th>Joined</th></tr></thead><tbody>{vols.map(p => <tr key={p.id}><td>{p.volunteer}</td><td>{p.phone}</td><td>{p.email}{p.times > 1 && <b> (signed up {p.times} times)</b>}</td><td>{[p.place, p.field, p.year].filter(Boolean).join(", ")}</td><td>{when(p.created_at)}</td></tr>)}</tbody></table></div> : <p>Nobody yet</p>}
      <div className="cols"><Split title="Doing now" rows={doing} /><Split title="College or company" rows={place} /><Split title="Branch or role" rows={field} /><Split title="Year" rows={year} /><Split title="Came from" rows={source} /></div>
      <h2>New Year page</h2>
      <div className="nums" style={{ marginTop: 0 }}><div><b>{sum("pick")}</b>clip picks</div><div><b>{sum("rehearse")}</b>rehearsals</div><div><b>{sum("midnight")}</b>played at midnight</div><div><b>{sum("share")}</b>share taps</div><div><b>{sum("finale")}</b>saw the fireworks</div></div>
      <div className="cols"><Split title="How fast they chose" rows={acted("speed", "detail")} /><Split title="Clips picked" rows={acted("pick", "scene")} /><Split title="Shared through" rows={acted("share", "detail")} /></div>
      <h2>How people use the site</h2>
      <p>Nobody is asked for this, and none of it says who they are. Started forms next to total signups shows how many give up halfway.</p>
      <div className="cols"><Split title="Time on the landing page" rows={used("stay", "Landing")} /><Split title="Time on New Year" rows={used("stay", "New Year")} /><Split title="How far down the landing page" rows={used("depth", "Landing")} /><Split title="Phone or computer" rows={acted("device", "detail")} /><Split title="Forms people started" rows={acted("form", "detail").map(r => ({ ...r, name: FORMS[r.name] || r.name }))} /><Split title="Saw the fireworks" rows={acted("finale", "detail")} /></div>
      <h2>Clip requests</h2>
      {asks.length ? <div className="scroll"><table><thead><tr><th>Film</th><th>Moment</th><th>When</th></tr></thead><tbody>{asks.map(r => <tr key={r.id}><td>{r.film}</td><td className="w">{r.scene}</td><td>{when(r.created_at)}</td></tr>)}</tbody></table></div> : <p>Nothing yet</p>}
      <h2>Everyone</h2>
      {people.length === 500 && <p>Showing the latest 500. The CSV has everyone.</p>}
      <div className="scroll"><table><thead><tr><th>Joined</th><th>Email</th><th>WhatsApp</th><th>Doing</th><th>College or company</th><th>Branch or role</th><th>Year</th><th>LinkedIn</th><th>Came from</th></tr></thead><tbody>{people.map(p => <tr key={p.id}><td>{when(p.created_at)}</td><td>{p.email}{p.times > 1 && <b> (signed up {p.times} times)</b>}</td><td>{p.phone}</td><td>{p.doing}</td><td>{p.place}</td><td>{p.field}</td><td>{p.year}</td><td>{p.linkedin}</td><td>{p.source}</td></tr>)}</tbody></table></div>
    </Shell>
  );
}
