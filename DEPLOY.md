# Going live on Cloudflare

One-time setup, about 20 minutes. Everything here happens in your own Cloudflare
account; the code is already wired for it.

## 1. Account and domain
1. Sign up at cloudflare.com (free plan is enough).
2. Add the site `yuvrajbakshi.com` and follow Cloudflare's steps to point your
   domain's nameservers at Cloudflare (done at the place you bought the domain).

## 2. Database and file storage
In this project folder:
```
npx wrangler login
npx wrangler d1 create portfolio
```
Copy the `database_id` it prints into `wrangler.toml` (replace the zeros). Then:
```
npx wrangler d1 migrations apply portfolio --remote
npx wrangler r2 bucket create portfolio-media
```

## 3. The site (Pages)
```
npx wrangler pages project create yuvrajbakshi --production-branch main   # once
npm run deploy                                                           # every update
```
It's live at `https://yuvrajbakshi.pages.dev`. To use your domain: dashboard →
Workers & Pages → yuvrajbakshi → Custom domains → Set up a domain →
`yuvrajbakshi.com` (works once the domain is on Cloudflare, step 1).

Optional: connect the GitHub repo instead (Workers & Pages → Create → Pages →
Connect to Git; build command `npm run build`, output `dist`) so every push deploys.

## 4. Lock down the admin (Cloudflare Access)
1. Dashboard → Zero Trust (free for up to 50 people). Pick a team name, e.g. `yuv`;
   your team domain becomes `yuv.cloudflareaccess.com`.
2. Access → Applications → Add → Self-hosted.
   - Application domain: `yuvrajbakshi.com`, path `admin` — and add a second
     path `api/admin` to the same application.
   - Policy: Allow, Include → Emails → `yuvrajb2006@gmail.com`.
   - Login method: "One-time PIN" (a code sent to your email) is the simplest.
3. Open the application's Overview and copy its **Application Audience (AUD) tag**.
4. In `wrangler.toml` set:
   - `ACCESS_TEAM_DOMAIN = "yuv.cloudflareaccess.com"` (your team domain)
   - `ACCESS_AUD = "<the AUD tag>"`
5. Run `npm run deploy`.

The API checks Access's signed token, the AUD tag, and your email on every
admin request, so even a misconfigured path can't be used by anyone else.

## Local development
```
cp .dev.vars.example .dev.vars        # once: lets /admin work on localhost
npm run db:migrate:local              # once: creates the local database
npm run dev:api                       # API on :8788 (leave running)
npm run dev                           # site on :5173, uses the API above
```
Without `dev:api` running, the site still works with its bundled content.
