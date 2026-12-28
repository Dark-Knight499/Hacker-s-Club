# Publishing

The site is a Next.js app on Vercel. Every push to `main` goes live by itself.

## First time

1. Push the code to GitHub.
2. [vercel.com/new](https://vercel.com/new): sign in with GitHub, import **Hacker-s-Club**, press Deploy. No settings to change.
3. In the project, open **Storage**, create a **Neon** database (free plan) and connect it to this project. Choose **Production only**. If asked about credentials, either kind works.
4. **Settings > Environment Variables:** add `ADMIN_PASSWORD`, at least 12 characters, for Production.
5. **Deployments:** open the newest one's menu and press **Redeploy**.
6. Sign up on the live site, then open `/admin` and check that you're there.

## Reviewing a clip

1. Open the pull request. **Only files in `public/clips` should have changed.** If anything else changed, read it carefully before doing anything.
2. Vercel may ask you to authorise a build from someone outside. Only do it after step 1, because a build runs their code.
3. Watch the whole clip.
4. Merge. It's live in a minute or two.

A clip with a mistake fails the build, and the log says exactly what to fix.

## If something goes wrong

- **"Signups aren't switched on yet":** the database isn't connected to Production, or you haven't redeployed since.
- **Dashboard asks for a password to be set:** `ADMIN_PASSWORD` is missing or shorter than 12 characters. Redeploy after adding it.
- **WhatsApp shows an old preview:** add `?v=2` to the link.
- **Lots of visitors:** Vercel's free plan includes 100 GB of traffic a month ([limits](https://vercel.com/docs/plans/hobby)). That's very roughly 18,000 plays of Endgame (5.3 MB). Smaller clips stretch it further. If it runs out, the site can stop until the limit resets.

GitHub Pages was the first plan. It can't receive forms, so we moved. The old workflow is in `archive/`.
