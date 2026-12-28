# Uploads: the build plan

**Status: built and tested on 29 December 2026, off until docs/12 is done.** Someone sends a clip on our site, you approve in `/admin`, and one press of Publish puts all approved clips live.

## The path of one clip

1. **Permit.** `/new-year/add` asks `POST /api/upload`. The server checks the switch, the limits and the name, then returns a 5-minute permit for one random file name, MP4 only, 25 MB at most.
2. **Upload.** The phone sends the file straight to a private Neon bucket. It never passes through Vercel.
3. **Check.** `POST /api/upload/done`: the server reads the file's real size, first bytes and length. Fails: deleted.
4. **Waiting.** Shows in `/admin`. Only a logged-in admin can play it, through a link that dies after 10 minutes.
5. **Approve.** The server makes a clean copy with ffmpeg: trimmed to 15 seconds before midnight and 10 after unless you change it, 720p, private details stripped, plus a picture from the midnight frame. Usually under 5 MB.
6. **Publish.** One press, one Git commit with every approved clip and picture, one deployment. After the deployment is live, the private copies are deleted.
7. **Everyone sees it.** Open pages check a tiny list every 5 minutes and when someone returns to the tab.

Decline deletes the file at once. Anything untouched for 14 days deletes itself.

## States

`uploading` > `checking` > `waiting` > `working` > `approved` > `publishing` > `published` > `live`, or `declined`, `refused`, `expired`, `removed`. A failed step goes back one state and says why. Every step can be pressed twice without doing damage.

## Limits

| Limit | Value | Why |
|---|---|---|
| Per browser | 3 a day, 10 tries | Normal people send one, and a bad connection shouldn't count |
| Per internet address | 20 a day | A whole college shares one address, so 3 would block everyone |
| Waiting clips | 40, then uploads close | Protects storage and your time |
| Upload size | 25 MB in, about 5 MB out | People can't shrink videos on a phone. We can |
| Length | 3 minutes in, 25 seconds out | Films, not whole songs |

Counted in the database, so every server sees the same number. Internet addresses are scrambled with a key that changes daily, and deleted after 24 hours. Same file twice: refused by its fingerprint.

## Watching for misuse

`/admin` shows: waiting, storage used, blocked tries today, last 10 uploads, and the **on/off switch**. Off means the button disappears and the API refuses. Off by default. It closes by itself at 40 waiting or 2 GB, and opens again when you've made room.

## Edge cases to test

- Upload cut off halfway, permit expired, permit used twice, someone else's permit
- A page, a program or a broken video renamed to .mp4
- Two tabs, double taps, two admins pressing Publish together
- Same film twice, very long names, names in Hindi, no moment given
- ffmpeg fails or runs too long: the clip stays waiting
- GitHub or the deployment fails: clips stay approved, nothing is deleted
- A clip removed while someone is waiting for midnight: their saved copy still plays
- A new clip arrives during someone's countdown: nothing on their screen moves
- Bucket or database down: the rest of the site works as before

## Secrets, in Vercel for Production only

The bucket's four keys, and `GITHUB_TOKEN`: fine-grained, this one repo, Contents read and write, expires in 30 days. ffmpeg runs without access to any of them.

## What was tested, and what wasn't

`tests/uploads.test.mjs` and `tests/uploads.py` cover everything above with a pretend bucket and a pretend GitHub. The path also passed on a separate S3 server that checks every signature.

**Not tested: the real Neon bucket, the real GitHub token, and ffmpeg on Vercel itself.** That's what your own three uploads are for.

**Rule for this year:** it stays on only if those three work by 6 pm on 30 December.

## Where the code is

| File | Does |
|---|---|
| `lib/uploads.mjs` | The whole life of a clip, limits, cleaning up |
| `lib/bucket.mjs` | Permits and the private bucket |
| `lib/mp4.mjs` | Is it a real video, and how long, without decoding it |
| `lib/video.mjs` | Cutting and shrinking |
| `lib/github.mjs` | One commit for many clips |
| `app/admin/scenes/` | The page you approve on |
