# Hackers Club

Everything needed to keep working on this project without explaining it again.

**Read `docs/README.md` first.** It maps everything: vision, decisions with reasons, brand, both pages, signups, publishing, events and backlog. `docs/private/` has founder notes and the conversation history. It's ignored by git: never commit it, quote it in public files, or move anything from it into the site.

**Keep it current.** After a change, add a line to `docs/02-decisions.md`, update the doc it touches, and tick or add items in `docs/09-backlog.md`.

**How to work with the founder:** think for yourself and disagree openly. Say so plainly when work is superficial. Pick the best option and build it instead of listing choices.

**Before saying something is done:** run `npm run check`, `npm run build`, `npm test` and, for page changes, `python tests/check.py`.

## What this is

Hackers Club is a home for outliers: people in tech and far outside it who bring crazy ideas and leave with the people to build them. Fun first, no entry criteria. Friends, co-founders and ventures come out of it. What we count internally is ideas that got a first version in front of real people.

- Name: **Hackers Club**, no apostrophe
- Headline: "We show what's possible with tech."
- Motto: "Think freely. Build wildly. Share openly."
- Not about: winning hackathons, placements, resumes, or seniors vs juniors

## Files

A Next.js app (App Router, plain JavaScript) on Vercel.

- `site/`: the four designed pages as hand-built HTML: `home.html`, `new-year.html`, `add.html`, `contribute.html`. Edit them directly. Each has its own styles and scripts.
- `app/route.js`, `app/new-year/route.js`, `app/new-year/add/route.js`: serve those pages. `lib/page.mjs` fills in `__SITE__` and `__CLIPS__`.
- `app/api/join`, `app/api/request`: where forms go. Shared checks are in `lib/api.mjs`.
- `app/api/fortune`, `app/api/event`: anonymous answers and counts. Never add a name, email, IP or id to them, or link them to signups.
- `lib/fortune.mjs`: the tiny fortune's questions and every line it can say.
- `lib/db.mjs`: the only file that talks to Postgres. Makes its own tables. Works with a password or with Vercel's short-lived tokens.
- `app/admin/`: private dashboard and CSV, behind `ADMIN_PASSWORD` (`lib/admin.mjs`).
- `public/clips/`: one video per clip, named `Film - Moment - 12.5.mp4`. Read by `lib/clips.mjs`, and a mistake fails the build.
- `public/scene.js`: the castle and fireworks. `public/count.js`: anonymous page counts.

## Run it

```
npm install
npm run dev
npm run check && npm run build && npm test
```

`/new-year?setup` helps find a clip's exact second. Forms need `.env.local` (see `.env.example`).

## Design rules

- Lime `#d4ff3a`, electric blue `#1f3bff`, navy `#0a1033`, pale lime `#f5ffd6`. The scheme is settled, don't change it.
- Mona Sans, very wide and very heavy for headlines.
- Never white text on lime. Text is navy, not black.
- One strong idea per screen. Before adding a section, ask whether it weakens the page.
- Short, plain, confident copy. No buzzwords, no made-up numbers, testimonials or members.
- Don't show the founder's name on the site. The contact line is "Write to the first outlier."
- Keep the secrets: five taps on the pawn, and the console message. Don't mention them publicly.
- Check every change at phone width (390px) and desktop.

## Still to do

See `docs/09-backlog.md`. First: deploy to Vercel, connect Neon, set `ADMIN_PASSWORD`, rehearse YJHD, test on real phones.

## Good to know

- The scenes are clips from studio films, so a takedown notice is possible. Keep them short.
- Review contributed clips: only `public/clips` should change, and watch the whole clip before merging.
- Never print or commit `.env.local`, the database address, or anyone's signup details.
