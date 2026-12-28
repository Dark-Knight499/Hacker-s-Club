# Turn on uploads

About 20 minutes, once. Until you finish, the site looks exactly as before.

## 1. Neon: a private bucket

1. Open the project, choose the **production** branch, then **Object storage**.
2. **Create bucket**, name it `uploads`, choose **Private**.
3. Go to **Settings**, then **Credentials**, then **Create credential**. Tick `storage:read` and `storage:write`. Copy the secret now, it's shown once.

## 2. GitHub: a small key

1. GitHub, your picture, **Settings**, **Developer settings**, **Fine-grained tokens**, **Generate new token**.
2. Expires in 30 days. Only this repository. Permissions: **Contents, Read and write**. Nothing else.

## 3. Vercel: the settings

Project, **Settings**, **Environment Variables**. Choose **Production** only, and mark the last two as sensitive.

| Name | Value |
|---|---|
| `UPLOADS_ENDPOINT` | Neon calls it `AWS_ENDPOINT_URL_S3` |
| `UPLOADS_REGION` | Neon calls it `AWS_REGION` |
| `UPLOADS_KEY` | `AWS_ACCESS_KEY_ID` |
| `UPLOADS_SECRET` | `AWS_SECRET_ACCESS_KEY` |
| `GITHUB_TOKEN` | the key from step 2 |

Then **Deployments**, the newest one, **Redeploy**. The page only learns the bucket's address while it's being built.

## 4. Try it before anyone else can

1. Open `/admin`, then **Scenes to approve**. If something is missing, it says what.
2. **Turn on**. Now send 3 scenes from your own phone at `/new-year/add`. One on mobile data.
3. Approve them, press **Publish**, wait 3 minutes, look at `/new-year`.
4. All three there? Leave it on. If not, **Turn off**. Nothing else on the site changes.

## If something goes wrong

| You see | Do this |
|---|---|
| "It didn't get through" on every upload | The bucket refuses our page. Check `UPLOADS_ENDPOINT`, redeploy, and check the bucket's CORS rule allows PUT from the site |
| "The token is wrong or has expired" | Make a new one, change it in Vercel, redeploy |
| "The video cleaner isn't installed" | Redeploy without the build cache |
| "Going live" for more than 10 minutes | Vercel, Deployments, open the red one. Your clips are still safe |
| Someone asks us to remove a scene | **Take down**, at the bottom of the same page |
| Someone floods it | **Turn off** |
