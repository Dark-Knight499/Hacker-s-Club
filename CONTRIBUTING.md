# Contributing

Half-finished is welcome. Your first pull request can be one line.

| Time | What | Where |
|---|---|---|
| 1 minute | Add a dare or a house rule | [`content/dares.txt`](https://github.com/Dark-Knight499/Hacker-s-Club/edit/main/content/dares.txt), [`content/rules.txt`](https://github.com/Dark-Knight499/Hacker-s-Club/edit/main/content/rules.txt) |
| 5 minutes | Add a movie moment | [`public/clips`](https://github.com/Dark-Knight499/Hacker-s-Club/upload/main/public/clips), named like `Film - Moment - 12.5.mp4` |
| An evening | Fix or build something | Pick from [`docs/09-backlog.md`](docs/09-backlog.md) |
| No GitHub | Request a scene on `/new-year`, or tick "I want to volunteer" when you join | Our site |

## If you're changing code

1. Fork the repo, then `npm install` and `npm run dev`.
2. Change one thing. Small pull requests get merged faster.
3. Run the checks:

| Command | What it does | Takes |
|---|---|---|
| `npm run check` | Clips, dares and rules are fine | 1 second |
| `npm run build` | The whole site builds | 30 seconds |
| `npm test` | Forms, dashboard, uploads and security, on a throwaway database | 30 seconds, after a build |
| `python3 tests/uploads.py` | Sends, approves and publishes a scene in a real browser | 1 minute, needs Playwright |
| `npm run test:browser` | Clicks through everything on phone and desktop | 10 minutes, needs Python and [Playwright](https://playwright.dev/python/) |

4. Open the pull request and say what you changed. A screenshot helps.

## A few rules

- Keep it dependency-light. Ask before adding a package.
- Never put a password, a connection string or anyone's details in the repo.
- Colours and tone are in [`docs/03-brand-and-voice.md`](docs/03-brand-and-voice.md).
- Pages are plain HTML in `site/`. `npm run dev` shows changes when you refresh.
