# Signups and dashboard

## Where a form goes

1. Someone presses the button on the site.
2. Their browser sends the answers to **our own API**: `/api/join` for signups, `/api/request` for clip requests.
3. The API checks them and saves them in a **Postgres database** (Neon, connected through Vercel).
4. We read them at **`/admin`** on the same site, with a password.

Nobody outside can read the database or the dashboard. No email is sent, so check `/admin` daily.

## Set it up once

See [07-publishing.md](07-publishing.md). In short: connect a Neon database, set `ADMIN_PASSWORD`, redeploy. The tables make themselves.

Until then, forms say "Signups aren't switched on yet. Nothing was saved."

## What we ask

**Screen 1:** email, what they're up to right now (Studying, Working, Building something, Figuring it out), and an "I want to volunteer" box. Saved as soon as it's sent.

**Screen 2:** WhatsApp number. Students: college, branch, year. Working: company, role. Everyone else: college or company, if any. LinkedIn is optional. Volunteers choose events, design, content or speakers.

If "left before screen 2" is high on the dashboard, make the number optional.

## The dashboard

Total, last 7 days, today, volunteers, how many left before screen 2, a 14-day chart, volunteers to message, breakdowns, clip requests, everyone, and a CSV download that opens in Excel or Google Sheets.

## See where people come from

Add `?from=` to links you share: `?from=instagram`, `?from=whatsapp`. The New Year page already sends `?from=newyear`.

## What else we collect

**From the cookie:** the six answers, the clip, the question they paused on most, total seconds, hour of the day, and where they came from. Only if the "Add my taps" box is ticked.

**From the New Year page:** counts of picks, rehearsals, midnight plays and shares, by clip and by app.

**Never:** names, emails, IP addresses or any id with either of these. A cookie can't be matched to a signup, and it should stay that way: the page promises it. Both are skipped when a browser sends the Global Privacy Control signal.

`/admin` shows both, with a separate CSV of every cookie answer. **Patterns worth looking for:** what gets in the way most (that's your next event topic), whether people who came from WhatsApp differ from Instagram, and which clip goes with which goal.

## Built-in care

- Every visit gets its own row, so typing someone else's email can't change or lock their signup. The dashboard counts each email once and marks repeats.
- Forms only work from our own site. A hidden field catches simple bots.
- Forms are limited per minute for each internet address, and the dashboard password to 10 tries in 10 minutes. The counts stay in memory and are never saved. Each server counts alone, so also add a rate limit rule for `/api/` in Vercel's Firewall. If a real attack starts, turn on Attack Mode.
- Pages send a Content Security Policy: only our own scripts, Google Cast and YouTube can run.
- Only real `.mp4`, `.jpg` and `.yaml` files can go in `public/clips`. Anything else fails the build.
- Connect the database to **Production only**, so a preview of someone's pull request can never reach real signups.
- Anything typed is stored as plain text, also in the CSV.

## Privacy

- The page promises that only organisers see phone numbers, and that contact is only about the club. Keep both.
- Ask before adding anyone to a WhatsApp group, because everyone there sees their number.
- To remove someone: Neon > SQL Editor > `delete from signups where email = 'their@email.com';`
- Message every volunteer within a day or two.

## Quiet counts

`public/count.js` sends rough time on page, how far down people scrolled, phone or computer, and which forms were started. No id, no cookie, nothing typed, and nothing at all if the browser asks not to be tracked. They sit in the `events` table and are never joined to signups.
