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
npx wrangler pages project create portfoliov1 --production-branch main   # once
npm run deploy                                                           # every update
```
It's live at `https://portfoliov1-k1x.pages.dev`. To use your domain: dashboard →
Workers & Pages → portfoliov1 → Custom domains → Set up a domain →
`yuvrajbakshi.com` (works once the domain is on Cloudflare, step 1).

Optional: connect the GitHub repo instead (Workers & Pages → Create → Pages →
Connect to Git; build command `npm run build`, output `dist`) so every push deploys.

## 4. The admin password
The admin is protected by one password. Only a salted hash of it is stored, as a
Cloudflare secret; the password itself is never in the code or sent to the browser.
```
npm run db:migrate:remote          # creates the sign-in tables (once)
npm run admin:hash                 # type the password; prints its hash
npx wrangler pages secret put ADMIN_PASSWORD_HASH --project-name portfoliov1
                                   # paste the hash when asked
```
Then redeploy (push, or `npm run deploy`). To change the password later, run the
last two commands again.

Brute force: 5 wrong tries from one IP locks it out for 15 minutes, 30 wrong tries
in an hour pauses all sign-in, and each wrong try is slowed down. Sessions last
12 hours (HttpOnly cookie) and end with Log out.

## Local development
```
cp .dev.vars.example .dev.vars        # once, then put your hash in it (npm run admin:hash)
npm run db:migrate:local              # once: creates the local database
npm run dev:api                       # API on :8788 (leave running)
npm run dev                           # site on :5173, uses the API above
```
Without `dev:api` running, the site still works with its bundled content.
