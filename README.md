# Hackers Club

**Home for the outliers.** Bring the crazy idea. Leave with the people to build it.

![A castle at night under fireworks, with the words Happy New Year](docs/images/ending.jpg)

Pick a movie moment. It plays itself **into midnight**. Then the castle lights up.

![The New Year page: a countdown and a row of movie scenes to pick from](docs/images/pick.jpg)

## Add something in a minute

No setup and no coding. Everything happens on GitHub's website.

| Add | How |
|---|---|
| **A dare** people get after the fireworks | [Open the list](https://github.com/Dark-Knight499/Hacker-s-Club/edit/main/content/dares.txt), write one line at the bottom |
| **A house rule** for the landing page | [Open the list](https://github.com/Dark-Knight499/Hacker-s-Club/edit/main/content/rules.txt), write one line |
| **A movie moment** | Name your video like the one below, then [drop it here](https://github.com/Dark-Knight499/Hacker-s-Club/upload/main/public/clips) |

Then press **Propose changes** and **Create pull request**. That's your first pull request. Once we approve it, it goes live.

## Name your video

The film, the moment, and the second that should land at 12:00:

```
Om Shanti Om - Picture abhi baaki hai - 12.5.mp4
```

MP4, under 25 MB, ideally under 30 seconds. **Not sure which second?** Open `/new-year/add` on our site, tap the moment, and it names the file for you.

<details>
<summary><b>What if I get the name wrong?</b></summary>

You mostly can't. All of these work:

- `om shanti om - picture abhi baaki hai - 12.5.mp4` (any capitals)
- `Om_Shanti_Om - 12,5s.MP4` (underscores, commas, no moment)
- `Endgame - The snap - 1m11.6.mp4` (minutes)

If something is missing, the check says exactly what to change. Two extras:

- **Start later:** `Om Shanti Om - The line - 4 to 12.5.mp4` starts at second 4.
- **Get credit:** add your name at the end, `... - 12.5 - Asha.mp4`.

</details>

## Change the code

You need [Node](https://nodejs.org) 20.9 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. The pages work straight away, without a database.

| Want to change | Look in |
|---|---|
| Dares and house rules | `content/` |
| Clips | `public/clips/` |
| The pages | `site/` |
| The castle and fireworks | `public/castle.js`, `docs/castle/` |
| What happens when a form is sent | `app/api/` |
| The private dashboard | `app/admin/` |
| Why things are the way they are | `docs/` |

Before a pull request, run `npm run check`, `npm run build` and `npm test`. More in [CONTRIBUTING.md](CONTRIBUTING.md).

<details>
<summary><b>Try the forms and the dashboard (needs a database)</b></summary>

1. Make a free Postgres database on [Neon](https://neon.com) and copy its connection string.
2. Copy `.env.example` to `.env` and fill in the two lines:

```
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
ADMIN_PASSWORD=at-least-12-characters
```

3. Run `npm run db`. It saves a test signup, reads it back and removes it. The tables make themselves.

`.env` is in `.gitignore`. Never commit it, and never paste a real connection string into an issue, a pull request or a chat.

</details>

Found a security problem? See [SECURITY.md](SECURITY.md).

## What we're about

Not just doing tech for placements or competing with others.

- Doing tech for fun
- Unleashing creativity
- Sharing fun projects with each other
- Fostering open source: sharing projects and contributing together
- Helping each other: resources across domains, honest stories about each field, solving errors
- Exploring new territories

We're building the community that would have made our own journeys easier.
