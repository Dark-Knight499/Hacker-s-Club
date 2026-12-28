# Hackers Club

**Home for the outliers.** Bring the crazy idea. Leave with the people to build it.

## Add your clip in 3 steps

Our New Year page plays your favourite movie moment **exactly at midnight**. Is yours missing? Add it. No coding.

**1. Cut your video.** MP4, under 25 MB, ideally under 30 seconds.

**2. Name it.** The film, the moment, and the second that should land at 12:00:

```
Om Shanti Om - Picture abhi baaki hai - 12.5.mp4
```

**3. [Drop it here](https://github.com/Dark-Knight499/Hacker-s-Club/upload/main/public/clips)**, press **Propose changes**, then **Create pull request**. Once we approve it, it goes live.

That's all. One video, no other files.

> **Even easier:** open `/new-year/add` on our site. Pick your video, tap the midnight second, and it names the file for you. Want other ways to help? See `/contribute`.

<details>
<summary><b>What if I get the name wrong?</b></summary>

You mostly can't. All of these work:

- `om shanti om - picture abhi baaki hai - 12.5.mp4` (any capitals)
- `Om_Shanti_Om - 12,5s.MP4` (underscores, commas, no moment)
- `Endgame - The snap - 1m11.6.mp4` (minutes)

If something is missing, the check tells you exactly what to change. Two extras, if you want them:

- **Start later:** `Om Shanti Om - The line - 4 to 12.5.mp4` starts at second 4.
- **Get credit:** add your name at the end, `... - 12.5 - Asha.mp4`.

</details>

## Fix or build something

```
npm install
npm run dev
```

Open http://localhost:3000. The pages work straight away. Forms and `/admin` need a database.

**Connect a database**

1. Make a free Postgres database on [Neon](https://neon.com) and copy its connection string.
2. Copy `.env.example` to `.env` and fill in the two lines:

```
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
ADMIN_PASSWORD=at-least-12-characters
```

3. Run `npm run db`. It saves a test signup, reads it back and removes it. The tables make themselves.

`.env` is in `.gitignore`. Never commit it, and never paste a real connection string into an issue, a pull request or a chat.

| Want to change | Look in |
|---|---|
| Clips | `public/clips/` |
| The pages | `site/` |
| What happens when a form is sent | `app/api/` |
| The private dashboard | `app/admin/` |
| Why things are the way they are | `docs/` |

Before you open a pull request: `npm run check`, `npm run build`, `npm test`.

## What we're about

Not just doing tech for placements or competing with others.

- Doing tech for fun
- Unleashing creativity
- Sharing fun projects with each other
- Fostering open source: sharing projects and contributing together
- Helping each other: resources across domains, honest stories about each field, solving errors
- Exploring new territories

We're building the community that would have made our own journeys easier.
