# Hackers Club

**Home for the outliers.** Bring the crazy idea. Leave with the people to build it.

## Add your clip in 3 steps

Our New Year page plays your favourite movie moment **exactly at midnight**. Is yours missing? Add it. No coding.

**1. Get your files ready.** Put these two in one place, with the same name:

```
om-shanti-om.mp4
om-shanti-om.yaml
```

**2. Write three lines** in the `.yaml` file:

```yaml
film: Om Shanti Om
scene: Picture abhi baaki hai
midnight: 12.5
```

`midnight` is the second in your video that should land at 12:00. `1:11.6` works too.

**3. [Drop both files here](https://github.com/Dark-Knight499/Hacker-s-Club/upload/main/public/clips)**, press **Propose changes**, then **Create pull request**. Done. Once we approve it, it goes live.

> **Even easier:** open `/new-year/add` on our site. Want other ways to help? See `/contribute`. Pick your video, tap the midnight second, and it makes the files for you.

<details>
<summary><b>Rules and extras</b></summary>

- MP4 only, under 25 MB, ideally under 30 seconds.
- File names use small letters, numbers and dashes.
- If a name has a colon, use quotes: `film: "Avengers: Endgame"`

You can also add:

| Add | What it does |
|---|---|
| `by: Your name` | Shows your name on the card |
| `start: 4` | Starts playing later in the video |
| `om-shanti-om.jpg` | Your own thumbnail. Without it, we use the midnight frame |

</details>

## Fix or build something

```
npm install
npm run dev
```

Open http://localhost:3000. The pages work straight away. Forms need a database, so copy `.env.example` to `.env.local` and fill it in if you want to try them.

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
