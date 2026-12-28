import { redirect } from "next/navigation";
import { allowed } from "../../../lib/admin.mjs";
import { LIMIT, approve, board, decline, publish, putBack, setUp, takeDown, turn } from "../../../lib/uploads.mjs";
import { Again, Press, Watch } from "./parts.js";
import "../admin.css";
import "./scenes.css";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // cleaning a big video takes a while
export const metadata = { title: "Scenes to approve", robots: { index: false } };

// Every button checks the login again. A page that was opened by an admin proves nothing.
const guard = work => async data => { if (!(await allowed())) redirect("/admin"); const said = await work(data); redirect("/admin/scenes" + (said ? `?said=${said}` : "")); };
async function flip(data) { "use server"; await guard(d => turn(d.get("on") === "1").then(() => {}))(data); }
async function yes(data) { "use server"; await guard(d => approve(String(d.get("id")), Object.fromEntries(["film", "scene", "by", "moment", "start"].map(k => [k, d.get(k)]))))(data); }
async function no(data) { "use server"; await guard(d => decline(String(d.get("id"))))(data); }
async function back(data) { "use server"; await guard(d => putBack(String(d.get("id"))))(data); }
async function off(data) { "use server"; await guard(d => takeDown(String(d.get("id"))))(data); }
async function send() { "use server"; await guard(() => publish())(); }

const SAID = { sent: "Sent. Vercel is putting the new scenes on the site now, usually in 1 to 3 minutes.", some: "Sent, except the ones with a note below.", none: "Nothing was published. See the notes below.", failed: "That didn't work, and nothing was lost. The reason is next to the clip.", token: "Add GITHUB_TOKEN in Vercel first, then redeploy." };
const NEEDS = { database: "the database", bucket: "UPLOADS_ENDPOINT, UPLOADS_KEY and UPLOADS_SECRET", cleaner: "ffmpeg (run npm install, or redeploy)", github: "GITHUB_TOKEN" };
const WHY = { closed: "Uploads were off", full: "Queue was full", today: "Over 3 in a day", crowd: "Too many from one network", file: "Not a real or complete video", length: "Over 3 minutes", moment: "Midnight outside the video", twice: "Same video again", big: "Over 25 MB" };
const ENDED = { live: "Live", published: "Going live", declined: "Declined", refused: "Blocked", expired: "Too old", removed: "Taken down", removing: "Taking down", working: "Cleaning", publishing: "Publishing" };
const mb = n => n < 1e5 ? "0 MB" : `${(n / 1048576).toFixed(1)} MB`, when = d => new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const Id = ({ u }) => <input type="hidden" name="id" value={u.id} />;

export default async function Scenes({ searchParams }) {
  if (!(await allowed())) redirect("/admin");
  const have = setUp(), missing = Object.keys(have).filter(k => !have[k]);
  if (!have.database || !have.bucket) return <main className="adm"><a href="/admin">Back to the dashboard</a><h1>Set up uploads first</h1><p>Still missing: {missing.map(k => NEEDS[k]).join(", ")}. The steps are in docs/12-turn-on-uploads.md.</p></main>;
  const { said } = await searchParams, b = await board(), of = (...s) => b.rows.filter(r => s.includes(r.state)), waiting = of("waiting"), good = of("approved"), busy = of("published", "publishing", "removing");
  return (
    <main className="adm">
      <a href="/admin">Back to the dashboard</a>
      <div className="top"><h1>Scenes to approve</h1>
        <form action={flip} className="switch"><input type="hidden" name="on" value={b.on ? "0" : "1"} /><b>{b.on ? b.full ? "Uploads are on, but full" : "Uploads are on" : "Uploads are off"}</b><Press quiet={b.on}>{b.on ? "Turn off" : "Turn on"}</Press></form></div>
      {SAID[said] && <p className="said" role="status">{SAID[said]}</p>}
      {missing.length > 0 && <p className="said" role="alert">Still missing: {missing.map(k => NEEDS[k]).join(", ")}.</p>}
      <div className="nums"><div><b>{waiting.length}</b>waiting, of {LIMIT.waiting}</div><div><b>{good.length}</b>ready to publish</div><div><b>{of("live").length}</b>live from uploads</div><div><b>{mb(b.bytes)}</b>stored, of 2 GB</div><div><b>{b.stops.reduce((s, r) => s + r.n, 0)}</b>blocked in 24 hours</div></div>
      {b.stops.length > 0 && <p>{b.stops.map(r => `${WHY[r.name] || r.name}: ${r.n}`).join(". ")}.</p>}

      <h2>Ready to publish</h2>
      {good.length ? <>
        <p>This is exactly what people will see. One press puts all of them on the site together.</p>
        <form action={send}><Press busy="Publishing...">{good.length === 1 ? "Publish 1 scene" : `Publish ${Math.min(20, good.length)} scenes`}</Press></form>
        <div className="shelf">{good.map(u => <article key={u.id}><video src={u.video} poster={u.photo} controls preload="none" playsInline /><h3>{u.film}</h3><p>{u.scene}{u.by_name && `, added by ${u.by_name}`}</p><p>{mb(u.clean_size)}, was {mb(u.size)}</p>{u.note && <p className="bad"><b>{u.note}</b></p>}<div className="btns"><form action={back}><Id u={u} /><Press quiet>Put back</Press></form><form action={no}><Id u={u} /><Press quiet sure="Really delete it?">Decline</Press></form></div></article>)}</div>
      </> : <p>Nothing yet. Approve a scene below and it lands here.</p>}

      {busy.length > 0 && <><h2>On their way</h2>{busy.map(u => <p key={u.id}><b>{u.film}</b>, {u.scene}. {ENDED[u.state]}, since {when(u.changed_at)}.</p>)}<p>If one is here for more than 10 minutes, open Deployments in Vercel and look for a red one. Nothing is lost until it&apos;s live.</p><Again /></>}

      <h2>Waiting for you</h2>
      {waiting.length ? <><p>Watch each one to the end, with sound.</p>{waiting.map(u => (
        <article className="one" key={u.id}>
          <form action={yes}><Id u={u} />
            <Watch src={u.video} moment={u.moment} start={u.start} seconds={u.seconds}>
              <label>Film, show or song<input name="film" defaultValue={u.film} maxLength={60} required /></label>
              <label>The moment<input name="scene" defaultValue={u.scene} maxLength={80} required /></label>
              <label>Added by<input name="by" defaultValue={u.by_name} maxLength={40} /></label>
              <p>{mb(u.size)}, {Math.round(u.seconds)} seconds long, sent {when(u.created_at)}</p>
              {u.note && <p className="bad" role="alert"><b>{u.note}</b></p>}
              <Press busy="Cutting and shrinking it...">Approve</Press>
            </Watch>
          </form>
          <form action={no} className="drop"><Id u={u} /><Press quiet sure="Really delete it?">Decline and delete</Press></form>
        </article>))}</> : <p>Nobody has sent a scene{b.on ? " yet" : ". Uploads are off"}.</p>}

      <h2>Before</h2>
      <div className="scroll"><table><thead><tr><th>Sent</th><th>Film</th><th>Moment</th><th>By</th><th>What happened</th><th></th></tr></thead><tbody>{of("live", "published", "declined", "refused", "expired", "removed").slice(0, 60).map(u => <tr key={u.id}><td>{when(u.created_at)}</td><td>{u.film}</td><td className="w">{u.scene}</td><td>{u.by_name}</td><td>{ENDED[u.state]}{u.note && `: ${WHY[u.note] || u.note}`}</td><td>{["live", "published"].includes(u.state) && <form action={off}><Id u={u} /><Press quiet sure="Really take it down?">Take down</Press></form>}</td></tr>)}</tbody></table></div>
    </main>
  );
}
