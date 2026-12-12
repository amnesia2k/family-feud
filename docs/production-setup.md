# Production setup

How production was set up for https://party-game.edumatrix.xyz, with the
links for each step. Use it to check the setup, repeat it on a new domain, or
rotate a key. Secret values never go in this file, in git or in chat: paste
them straight into the dashboard or CLI that needs them.

| Piece | Production |
|---|---|
| Site | https://party-game.edumatrix.xyz (Vercel project `party-game`) |
| Convex | project `party-game`, deployment `silent-fly-992` (dev is `wonderful-eagle-251`) |
| Clerk | app `party-game` (`app_3NLINc642FgqfVwyySBYHw6yhjQ`), production instance `ins_3NMXaKgX6R0f6xD919wN6DFOZT2` |
| GitHub | `amnesia2k/family-feud`: a merge to `master` deploys |

Order matters: Convex refuses its first deploy until both of its environment
variables are set (`convex/convex.config.ts` declares them), and those need
the Clerk production instance first.

---

## 1. Clerk production instance

Dashboard: https://dashboard.clerk.com/apps/app_3NLINc642FgqfVwyySBYHw6yhjQ/instances/ins_3NMXaKgX6R0f6xD919wN6DFOZT2

1. Create the production instance on the domain, copying the dev settings
   (done through the Clerk MCP tool `create_production_instance`; in the
   dashboard it is the environment switcher › **Production** › create).
   The copy brings over sign-in options, username, the `aud: "convex"`
   session claim and the 8-character password minimum.
2. **Password rules.** Clerk charges for upper/lower/number/special rules in
   production, so Clerk enforces only the 8-character minimum (both
   instances) and our screens enforce the other four
   (`src/features/auth/password-rules.ts`). Settings:
   https://dashboard.clerk.com/apps/app_3NLINc642FgqfVwyySBYHw6yhjQ/instances/ins_3NMXaKgX6R0f6xD919wN6DFOZT2/user-authentication/email-phone-username
3. **DNS records** at the DNS provider of `edumatrix.xyz` (Cloudflare: set
   them to "DNS only", grey cloud):

   | Type | Name | Value |
   |---|---|---|
   | CNAME | `clerk.party-game` | `frontend-api.clerk.services` |
   | CNAME | `accounts.party-game` | `accounts.clerk.services` |
   | CNAME | `clkmail.party-game` | `mail.kz15wnulbfkl.clerk.services` |
   | CNAME | `clk._domainkey.party-game` | `dkim1.kz15wnulbfkl.clerk.services` |
   | CNAME | `clk2._domainkey.party-game` | `dkim2.kz15wnulbfkl.clerk.services` |
   | TXT | `_dmarc.party-game` | `v=DMARC1; p=none;` |

   Check verification (DNS, SSL, mail) on the Domains page:
   https://dashboard.clerk.com/apps/app_3NLINc642FgqfVwyySBYHw6yhjQ/instances/ins_3NMXaKgX6R0f6xD919wN6DFOZT2/domains
4. **API keys** (publishable `pk_live_…`, secret `sk_live_…`), used by Vercel
   in step 4:
   https://dashboard.clerk.com/apps/app_3NLINc642FgqfVwyySBYHw6yhjQ/instances/ins_3NMXaKgX6R0f6xD919wN6DFOZT2/api-keys
5. **Webhook** that keeps the Convex `users` table in sync and purges a
   deleted host's data:
   https://dashboard.clerk.com/apps/app_3NLINc642FgqfVwyySBYHw6yhjQ/instances/ins_3NMXaKgX6R0f6xD919wN6DFOZT2/webhooks
   - Endpoint URL: `https://silent-fly-992.convex.site/clerk-users-webhook`
     (Convex's address, not the site's, so it can be created before the
     first deploy)
   - Events: `user.created`, `user.updated`, `user.deleted`
   - Copy its **Signing Secret** (`whsec_…`) for step 2.

## 2. Convex production deployment

Dashboard: https://dashboard.convex.dev/d/silent-fly-992

1. Environment variables (dashboard › Settings › Environment Variables:
   https://dashboard.convex.dev/d/silent-fly-992/settings/environment-variables,
   or the CLI):

   ```sh
   bunx convex env set --prod CLERK_JWT_ISSUER_DOMAIN https://clerk.party-game.edumatrix.xyz
   bunx convex env set --prod CLERK_WEBHOOK_SECRET <whsec_… from step 1.5>
   ```
2. **Deploy key** for Vercel: Settings › General › **Generate Production
   Deploy Key**, with the `deployment:deploy` permission:
   https://dashboard.convex.dev/d/silent-fly-992/settings

Guide: https://docs.convex.dev/production/hosting/vercel

## 3. Google sign-in (own credentials)

Production can't use Clerk's shared Google credentials.

1. Clerk › SSO connections › **Google** › turn on **Use custom credentials**,
   copy the **Authorized redirect URI**
   (expected: `https://clerk.party-game.edumatrix.xyz/v1/oauth_callback`):
   https://dashboard.clerk.com/apps/app_3NLINc642FgqfVwyySBYHw6yhjQ/instances/ins_3NMXaKgX6R0f6xD919wN6DFOZT2/user-authentication/sso-connections
2. Google consent screen (first time only): app name, support email,
   authorised domain `edumatrix.xyz`, audience **External**, then
   **Publish app** so any Google account can sign in:
   https://console.cloud.google.com/auth/branding
3. Create the OAuth client, type **Web application**:
   https://console.cloud.google.com/auth/clients/create
   - Authorised JavaScript origins: `https://party-game.edumatrix.xyz`
   - Authorised redirect URIs: the URI from step 3.1
4. Paste the **Client ID** and **Client Secret** into Clerk's Google settings
   (link in 3.1) and save. Test with **Continue with Google** at
   https://party-game.edumatrix.xyz/sign-in.

Clerk's guide: https://clerk.com/docs/authentication/social-connections/google

## 4. Vercel project

Project: https://vercel.com/amnesias-projects-0bc0eb05/party-game

1. Connected to GitHub `amnesia2k/family-feud`; production branch `master`
   (Settings › Git: https://vercel.com/amnesias-projects-0bc0eb05/party-game/settings/git).
2. Build settings come from `vercel.json`: `bun install`, then
   `bunx convex deploy --cmd 'bun run build'` (pushes the Convex functions
   to prod, then builds Next.js against them). Preview builds are skipped
   (`ignoreCommand` runs `scripts/vercel-ignore-build.sh`, which logs its
   decision) until they get their own Convex deploy key.
3. Environment variables, **Production** only
   (https://vercel.com/amnesias-projects-0bc0eb05/party-game/settings/environment-variables):

   | Key | Value |
   |---|---|
   | `CONVEX_DEPLOY_KEY` | step 2.2 (mark sensitive) |
   | `CLERK_SECRET_KEY` | `sk_live_…` from step 1.4 (mark sensitive) |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_live_…` from step 1.4 |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/` |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/` |
   | `SITE_URL` | `https://party-game.edumatrix.xyz` |
   | `PUBLIC_URL` | `https://party-game.edumatrix.xyz` |
   | `CLERK_DISABLE_AUTO_PROXY` | `1` |

   **Why `CLERK_DISABLE_AUTO_PROXY`:** `@clerk/nextjs` 7.14+ routes Clerk
   through `/__clerk` on the site when Vercel's production URL is a
   `*.vercel.app` address (as it was before the domain was attached). On the
   custom domain that path returns 404, the Clerk script never loads and
   sign-in hangs ("Failed to load Clerk JS"). Clerk has its own verified
   domain, `clerk.party-game.edumatrix.xyz`, so the proxy is turned off.

   `NEXT_PUBLIC_CONVEX_URL` is not set here: `convex deploy` provides it to
   the build. A change to any variable takes effect on the next deploy.
4. Domain `party-game.edumatrix.xyz` (Settings › Domains:
   https://vercel.com/amnesias-projects-0bc0eb05/party-game/settings/domains),
   with the record Vercel shows (a CNAME `party-game` to Vercel) at the DNS
   provider.

The `*.vercel.app` deployment links ask for a Vercel login (Deployment
Protection); the custom domain is public. Clerk production works only on the
custom domain.

## 5. Checks after a deploy

- Deploys: https://vercel.com/amnesias-projects-0bc0eb05/party-game/deployments
- Convex logs: https://dashboard.convex.dev/d/silent-fly-992/logs
- Clerk logs: https://dashboard.clerk.com/apps/app_3NLINc642FgqfVwyySBYHw6yhjQ/instances/ins_3NMXaKgX6R0f6xD919wN6DFOZT2/logs
- Sign up at https://party-game.edumatrix.xyz/sign-up: the email code comes
  from the domain, and Convex's `users` table gains a row
  (https://dashboard.convex.dev/d/silent-fly-992/data?table=users), which
  shows the webhook works.
- `/host` sends a signed-out visitor to `/sign-in`.

## Status

- [x] Clerk production instance, DNS, SSL and mail verified
- [x] Clerk webhook; Convex prod env vars
- [x] Vercel project, env vars, GitHub deploys, domain
- [x] Google OAuth credentials on Clerk production
- [x] Sign-in test on the live domain (Google)
- [ ] Full game rehearsal on real phones over mobile data
- [ ] Old VPS retired after a quiet week
