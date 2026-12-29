# Decisions

Newest at the bottom. Dates are 2026.

| Date | Decision | Why | Rejected |
|---|---|---|---|
| 22 Dec | Build the club's story around something specific, not "curious minds" | The original text could belong to any college club | Posting the original message as the charter |
| 22 Dec | Newsletter belongs to the club, as a web magazine | A separate project would compete for time, and email apps break fancy layouts | Scraped content in a nice layout |
| 22 Dec | Signups go to a private Google Sheet | Free, needs no server, and doubles as the dashboard | A claude.ai database (visitors must sign in), Supabase (more setup than needed now) |
| 22 Dec | Save the email first, ask for details on a second screen | If someone leaves halfway, we still have their email | One long form |
| 22 Dec | Headline: "We show what's possible with tech" | Confident and specific | "We are the talented people" (clashes with "anyone can speak") |
| 22 Dec | The opening is a black hole you scroll through | Its edge is the event horizon, and the motto is about what's past the horizon | The first chess-themed cover |
| 22 Dec | Mona Sans, very wide and heavy | GitHub Octoverse energy, and the typeface is open source | Bodoni (too fashion), copying GitHub's mascot or logo |
| 22 Dec | Drop "What are you building?" for "What are you up to right now?" | Most people aren't building yet, and the question made them feel they don't belong | Keeping it on screen 1 |
| 22 Dec | WhatsApp number and college or company on screen 2, LinkedIn optional | Many first and second years don't have a decent LinkedIn | Asking for age and gender |
| 22 Dec | Electric blue and lime | Most energy of the options tried | Pink and red (felt like a beauty brand), black and white into orange, teal and lilac |
| 22 Dec | Hidden queen: five taps on the pawn | A pawn that crosses the board becomes a queen, which is the motto as a chess rule | Announcing it publicly |
| 22 Dec | Name is Hackers Club, no apostrophe | Clearer, and simpler for handles and links | Hacker's Club |
| 22 Dec | Replace the crossed-out "Why we meet" list with "Home for the outliers" | It gave the biggest type to what the club isn't | "To win hackathons" and similar, crossed out |
| 22 Dec | Replace the Farewell Stream section with "Bring the crazy idea. Leave with the people to build it." | Seniors vs juniors isn't the core | Leading with one event |
| 22 Dec | Promise people and building publicly, not funding | No funding story to tell yet | "We help you get funded" |
| 22 Dec | The boxed hero button became a glowing ring that rides you through the hole | The box looked like Netflix, and it let people skip the best part | "Let me in" button |
| 22 Dec | "I want to volunteer" is a tick box on the form | Few people volunteer for a club they haven't joined | A "Want to volunteer?" button at the end (added, then removed) |
| 22 Dec | Founder stays anonymous on the site: "Write to the first outlier" | One of them, just first | Full name, "mastermind", "the ultimate outlier", LinkedIn link |
| 22 Dec | New Year page plays preloaded scenes by itself | One tap, nothing to work out | A calculator where people typed the timing (kept in the archive) |
| 22 Dec | Host clips as files and download them fully before midnight | Slow internet or a YouTube ad can't spoil it | YouTube embeds (still supported) |
| 22 Dec | Rehearsal is always 10 seconds to midnight | People can feel it, film it and share it before the 31st | Playing the whole lead-in |
| 22 Dec | Leave the black hole's background alone | It's the image people remember | More effects behind it |
| 28 Dec | One folder per scene: video, thumbnail, `scene.json` | Easy to add, review and remove | One big list in the code |
| 28 Dec | "Add your scene" page builds the folder in the browser | Contributing without code | Asking everyone to write JSON |
| 28 Dec | GitHub Pages | Free, and publishes by itself after each merge | Next.js |
| 28 Dec | **Changed:** Next.js on Vercel | Forms need somewhere to go. GitHub Pages can't receive them, and now one app has the site, the API and the dashboard | GitHub Pages plus a Google script |
| 28 Dec | **Changed:** Postgres and our own `/admin`, instead of a Google Sheet | One place, one deploy, nothing to copy between them. The CSV still opens in Sheets | Google Apps Script (kept in the archive) |
| 28 Dec | **Changed:** clips are flat files, `name.mp4` and `name.yaml` | No nested folders. Two files, three lines | One folder per scene with `scene.json` |
| 28 Dec | The two designed pages stay as hand-built HTML in `site/`, served by Next.js | They were finished and tested. Rewriting them in React days before launch risks breaking them for no visible gain | A full React rewrite |
| 28 Dec | Trimmed Endgame from 15.5 MB to 5.3 MB | Loads faster, and free traffic goes three times further | Full-length clip |
| 28 Dec | Fortune cookie built from six taps, the chosen clip and where people hesitate | It should notice something about you. Same taps, same fortune | Random fortunes |
| 28 Dec | Cookie answers are never linked to signups, names, emails or IP addresses | People answer honestly when it isn't tied to them, and we don't want to hold a psychological profile of anyone | Joining cookie answers to the signup list |
| 28 Dec | **Changed:** rehearsal is 10 seconds of countdown, then the clip from its start to its moment | People get the whole build-up, and it works after New Year too | Jumping in 10 seconds before midnight |
| 28 Dec | Share through WhatsApp, X, Telegram, copy link, and a story card | One tap to where friends already are. Instagram has no share link, so it gets an image | One generic share button |
| 28 Dec | **Changed:** the fortune is a small white slip on the celebration screen, with no cookie drawing | The big page and the drawn cookie looked suspicious, and it belongs to the moment after the clip | A separate fortune page (kept in the archive) |
| 28 Dec | Play on TV: Chromecast in Chrome, AirPlay in Safari | New Year is watched together, on the big screen | Only casting the browser tab |
| 28 Dec | A `/contribute` page | One link to send anyone who wants to help, coder or not | Only the README |
| 28 Dec | **Changed:** a clip is one video, and its name holds everything | Two or three files with matching names meant too many ways to slip | `name.mp4` with `name.yaml` |
| 28 Dec | The New Year page got its own world: a chess castle under the black hole | The old one looked plain next to the landing page | A flat blue sky |
| 28 Dec | The ending is fireworks over the castle, after the video finishes | The scene people picked shouldn't be covered | Fireworks over the video at midnight |
| 28 Dec | Quiet counts: time on page, scroll depth, phone or computer, forms started | We learn without asking, and nothing says who it was. Pages say so | Asking people more questions |
| 28 Dec | Security pass before launch | See `05-signups-and-dashboard.md` | Launching first |
| 28 Dec | **Changed:** the castle is only at the end, and it's a real 3D render | The drawn one looked flat, and an ending should be a surprise | A drawn castle on the opening |
| 28 Dec | **Removed:** the fortune quiz | A quiz is work. A line from what they already did, plus a random dare, is a gift | Six questions (kept in `archive/fortune-quiz/`) |
| 28 Dec | After the fireworks, people go to the real signup form | One form, one place | A second, email-only form |
| 28 Dec | Dares and house rules live in `content/`, one per line | The smallest first pull request is one line of text | Lists inside the page code |
| 28 Dec | Uploads: planned only, files beside the database, after New Year | Opening uploads to strangers needs watching | Storing videos in Postgres |
| 29 Dec | **Removed:** the contribute page. Its link now goes to the README on GitHub | It looked bad and repeated the README | Redesigning it |
| 29 Dec | The ending shows only the castle and the wish. A dare, sharing and joining wait below, for people who scroll | Two cards covered the best moment | Cards on top of the castle |
| 29 Dec | The way through the black hole opens in five greens, then arcs rise behind the pawn | One flat lime felt empty | A plain lime screen |
| 29 Dec | **Changed:** uploads go ahead now, behind a switch that starts off. Approve one by one, publish in one batch | These clips are for this New Year, so waiting until January makes no sense | After New Year; a deployment per clip |
| 29 Dec | **Changed:** back to one flat lime opening, without the green rings and arcs | The plain one looked better | Five greens and arcs |
| 29 Dec | Scenes sit in rows by kind of story, with three big ones on top. Every row ends with "Your scene here" | Twenty equal boxes gave no place to start, and people should see that they can add their own | One flat grid; one "Add yours" card at the end |
| 29 Dec | The New Year page opens like a film: 5 to 1, then what midnight could be, with Skip. Cards are clean photos that move when you point at them | Logos, grey boxes and text over faces made it look bad | YouTube's own thumbnails |
| 29 Dec | People can add a scene with a YouTube link and three times. It waits for a yes on the dashboard, and their own page works right away | Most people have a link, not a file | Only uploads through GitHub |
