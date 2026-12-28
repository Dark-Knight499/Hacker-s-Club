# Security

Found a hole? Please don't open a public issue. Write to harshrajivjain2005@gmail.com with what you did and what happened. We'll reply, fix it, and thank you by name if you like.

## What's protected, and how

| Risk | What stops it | Tested in |
|---|---|---|
| Changing or locking someone's signup | Every visit gets its own row and its own secret id | `tests/security.test.mjs` |
| SQL in a form | Values never become part of a query | same |
| Scripts typed into forms, links or clip names | Everything is escaped, and a Content Security Policy only runs our own scripts | same, `tests/edge.py` |
| Formulas that run in Excel | The CSV export disarms them | same |
| Guessing the dashboard password | 12 characters or more, 10 tries in 10 minutes, signed logins that expire | same |
| Spam | Limits per minute for each internet address, small request sizes, a hidden trap field | same |
| Forms sent from another website | The origin is checked | same |
| A harmful file in a clip pull request | Only real MP4, JPG and YAML files pass, no links to other files | `tests/api.test.mjs` |
| An upload that isn't a video, or is swapped after the check | The permit fits one name, type and size. The file is moved out of reach before it's checked | `tests/uploads.test.mjs` |
| Flooding us with uploads | 3 a day per browser, 20 per network, 40 waiting, 2 GB, counted in the database | same |
| Something nasty hidden in a video | Nothing is public until a person approves it. Then only a freshly made copy goes live, without the original's hidden details | same |
| Knowing who sent a clip | Addresses are scrambled with a key that changes daily, and gone after 24 hours | same |
| Leaking secrets | `.env` is ignored by Git, and errors never show details | same |

## What isn't, yet

- **Limits are a speed bump.** Each server counts alone. Add a rate limit rule for `/api/` in Vercel's Firewall, and turn on Attack Mode if someone floods the site.
- **One shared dashboard password.** Changing it logs everyone out.
- **We don't check that an email belongs to whoever typed it.** Repeats are marked on the dashboard.
- **ffmpeg opens approved uploads on our own server.** It gets no secrets, no internet and a time limit, but it isn't a separate machine. Don't approve a video you find suspicious, and keep `ffmpeg-static` up to date.
- **Someone patient can fill the queue** from many networks. Turn uploads off in `/admin`, decline, and turn them on again.
- **The GitHub key can write to this repo.** That's why it's for one repo and lasts 30 days.
- **Clips are judged by a person.** Watch the whole video before you approve it, with sound.

## If something leaks

1. Reset the database password in Neon, and change `ADMIN_PASSWORD`.
2. Update both in Vercel, then redeploy.
3. If it was ever committed, resetting is the fix. Deleting the commit is not enough.
