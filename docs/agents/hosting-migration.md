# Handoff: moving the sites from Vercel to Hetzner + Coolify (2026-11-30)

> **Status 2026-12-08:** production cut over on 2026-11-30 (release #858; DNS switched by the owner around 21:10 UTC; Coolify applications `website-production` and `admin-production` auto-deploy `main`). Steps 1 to 6 below are done; what remains is step 7 (two clean weeks, then pausing the Vercel projects, with the owner's go), the off-server backup of `sites-1` (step 1.2), and the server hardening listed in the overnight review of 2026-12-08 (owner steps: Hetzner firewall, Coolify settings, Traefik access-log retention). The table below is the state of 2026-11-30 before the cutover, kept for history.

For the session that finishes the move, Claude or human. Read `CLAUDE.md`, [safety](safety.md), [workflow](workflow.md) and [release](release.md) first, then this page, then [DEPLOYMENT.md](../../DEPLOYMENT.md#self-hosted-hetzner--coolify), which describes the self-hosted setup itself. The owner wants this closed during the week of 2026-11-30.

Everything below marked _measured_ was read on 2026-11-30 through the Coolify API, the Vercel API, GitHub Actions or this repository. The rest comes from the work sessions of 2026-11-05 and 2026-11-06.

## The owner's rules for this move

These come from the owner and override any convenience:

1. **Stop whenever something is needed from him**, and say exactly what, in order (click-paths, commands). Then verify the result yourself.
2. **Never migrate or do anything destructive without asking first**, even if this page lists it as the next step. That covers: a DNS change, an environment variable push to production, a release to `main`, enabling or disabling anything on the production domains, pausing or deleting a Vercel project, removing a domain from Vercel, cancelling or changing a paid plan, deleting a Coolify resource.
3. **Reversible preparation needs no ask**: branches, PRs into `dev` (merged by you once CI is green), Coolify resources on temporary `sslip.io` addresses that serve no real domain, read-only checks.
4. **"As clean as possible"**: each step verified before the next one, with a written rollback.
5. **Never put secrets in the repository, an issue or the chat** (the repository is public). Values live in Proton Pass and are pushed from the owner's Mac with `npm run env:push`. Never paste the Coolify token anywhere.
6. The release `dev` → `main` is merged only after his « merge it » for that release, as always.

## Decisions already taken (2026-11-05 and 2026-11-06)

- One Hetzner Cloud server with Coolify, builds on the server from one Dockerfile per app, one build at a time.
- Staging (`dev.`, `admin-dev.`) on the `dev` branch behind HTTP basic auth; **no per-PR previews** on the server.
- **Vercel Analytics and Speed Insights are removed.** Google Analytics 4 stays behind the cookie banner. The owner wants **Coolify's own traffic analytics** turned on instead (the one Vercel feature he wants to keep an equivalent of); Umami, self-hosted in one click, is the fallback if page-level stats are wanted later.
- The legal pages name **Hetzner Online GmbH** as host from the day production moves (not before: they would be false).
- **DNS stays at Squarespace** (Google Cloud DNS nameservers behind it). The owner edits the records himself.
- Supabase (database, auth, storage, edge functions), Cloudinary, the mobile apps and the GitHub Actions jobs don't move: the domains stay the same, so they don't notice.
- Pace: staging first, production after a week of green staging, then two clean weeks before the Vercel projects are paused.

## Where things stand

| Piece                       | State                                                                                                                                                                                                                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server                      | Hetzner Cloud **CPX22** (`sites-1`, 4 GB of memory; the planned CX33 was out of stock on 2026-11-06), Ubuntu 24.04, SSH by key, fail2ban, 4 GB swap                                                                                                                                                                       |
| Coolify                     | **4.7.10** at `https://coolify.thomasmoserdev.com` (auto-updates on; it was 4.6.0 on 2026-11-06). Server `localhost` = `sites-1`, concurrent builds **1**, Traefik proxy, Sentinel on, metrics **off** (_measured_)                                                                                                       |
| GitHub App                  | `lbt-coolify`, installed on this repository only, no PR previews                                                                                                                                                                                                                                                          |
| Coolify project             | `Le Bon Temperament`, one environment `staging` with `website-staging` and `admin-staging`. **No production applications exist yet** (_measured_)                                                                                                                                                                         |
| Staging                     | `dev.` and `admin-dev.lebontemperament.com` served by the server since 2026-11-06, Let's Encrypt certificates, basic auth (401 without it, _measured_), auto-deploy from `dev`. Last deployment `c1008ea` on 2026-11-23, healthy (_measured_; `dba1580` changed e2e files only, outside the watch paths)                  |
| E2E against the new staging | Green every day from 2026-11-23 to 2026-11-29, plus a manual run on 2026-11-23 (_measured_). **Gate « one week of green staging » is passed.**                                                                                                                                                                            |
| Production                  | Still on **Vercel**: `www.`, `admin.` and the bare domain are attached to the Vercel projects, DNS points to Vercel (_measured_). `main` is `237da9b` (release #845), `dev` is 2 commits ahead (e2e timeout only)                                                                                                         |
| Code                        | Done and on `main`: Dockerfiles and standalone output (#821), `APP_ENV` with `VERCEL_ENV` fallback (#821), Coolify targets in `env:push` (#822, #823), staging docs (#824), e2e basic auth. **Not done**: Vercel Analytics removal, legal pages, production Coolify targets in `env/targets.json`, post-cutover docs      |
| Vercel                      | Team `le-bon-temperament` still on Pro; usage still billed through 2026-11-28 and the billing lists a **Speed Insights Plus** license (_measured_). Vercel still builds `dev` on every merge although no domain points there. `dev.` and `admin-dev.` are still attached to the Vercel projects (harmless; cleanup asked) |
| Off-server backups          | **Not set up for `sites-1`**: the only S3 storage in Coolify belongs to another project (_measured_). Hetzner's own server backups were to be ticked at creation; not verifiable from here                                                                                                                                |

Other projects of the same Vercel team (`la-minute-cine`, `taylorssecretgarden`, `repo-monitor-app`, `repo-monitor-web`) are **out of scope here**: they are migrated from another project. Vercel Pro can only be cancelled once all of them have left the team, so **cancelling Pro is not part of this handoff**; this work ends with the two LBT Vercel projects paused.

## Access the next session needs (owner's part, first)

Ask the owner to check these in the Claude project that takes over, before anything else:

1. **The Coolify API token** as the secret `COOLIFY_API_TOKEN` in that project's cloud environment (Project settings › Cloud environment). He can reuse the token named `claude-cloud` (Coolify › Keys & Tokens) or create a new one with the `write` and `deploy` permissions (not root). Never in the chat.
2. **Allowed domains** in the same environment: `coolify.thomasmoserdev.com`, `lebontemperament.com`, `www.lebontemperament.com`, `admin.lebontemperament.com`, `dev.lebontemperament.com`, `admin-dev.lebontemperament.com` and `*.sslip.io`. On 2026-11-30 the production names were still refused from the cloud session (_measured_), so the post-cutover checks need them.
3. The Vercel and Supabase connectors, for read-only checks.

From a cloud session, Node's `fetch` needs `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt` to go through the proxy. Coolify's OpenAPI spec is readable from `raw.githubusercontent.com/coollabsio/coolify/v4.x/openapi.json` (coolify.io itself may be blocked).

## What remains, in order

Steps marked **Stop** wait for the owner's explicit go in the conversation.

### 1. Close the server's open items (reversible)

1. **Memory.** Four Next.js apps on 4 GB plus Coolify is tight. Turn on the server's metrics (Sentinel is already on), look at the memory of the two staging apps under load, and estimate the four. If it doesn't fit, propose resizing to a CX33/CPX32 (8 GB) **before** creating the production apps: a resize is a paid change and a reboot of staging, so it is a **Stop**.
2. **Backups outside the server.** Coolify's own database should be dumped to S3-compatible storage (the plan said Cloudflare R2, free up to 10 GB; Hetzner Object Storage is the alternative). The bucket and its key are created and stored in Coolify by the owner (**Stop**: account and money). Then check the first backup lands. Ask him to confirm Hetzner's server backups are on for `sites-1`.
3. **Alerts.** Check Coolify's notifications (failed deployment, disk, server unreachable) reach the owner's email, and that UptimeRobot will watch `www.` and `admin.` after the move.
4. **Basic auth limit.** On 4.6.0 a password over 31 characters broke the save ([DEPLOYMENT.md](../../DEPLOYMENT.md#coolify-applications)). Keep the rule; re-test only if it matters.

### 2. Prepare the code (PRs into `dev`, reversible)

1. **Production targets for `env:push`**: once the production applications exist (step 3), add `coolify.website.production` and `coolify.admin.production` to `env/targets.json` (kind `coolify`, templates `website.production` and `admin.production`, `"production": true`), like the staging ones. The `coolify-production` group then picks them up. `npm run env:check` must stay green.
2. **The cutover PR, opened early but merged only on cutover day** (it would be false before):
   - remove `@vercel/analytics` and `@vercel/speed-insights` from both apps: `apps/website/components/cookies/VercelAnalytics.tsx`, `ConditionalVercelAnalytics.tsx` and its use in `components/LayoutShell.tsx`, the `vercel` category of `CookieConsentConfig.ts` (and its texts), `Analytics` in `apps/admin/app/layout.tsx`, both `package.json` files and the lockfile;
   - `apps/website/app/mentions-legales/page.tsx`: « Hébergeur » becomes Hetzner Online GmbH, with the address and website from Hetzner's own legal notice (copy them from there, don't write them from memory);
   - `apps/website/app/politique-de-confidentialite/page.tsx`: Vercel as processor (host, logs, analytics, admin analytics) becomes Hetzner as host in Germany (EU); describe Coolify's traffic analytics as server-side counting from access logs, with no cookie and nothing sent to a third party; Vercel Analytics and Speed Insights disappear. Read the page whole: Vercel appears in about ten places;
   - this is a change visitors can see, already approved by the owner (decision 6); show him the new legal texts in the PR before merging.
3. **Docs after the move** (can go in the same PR or the next): [DEPLOYMENT.md](../../DEPLOYMENT.md) becomes self-hosted first, with Vercel as history; [release.md](release.md) checks the Coolify deployments instead of `vercel ls` and rolls back by redeploying the previous commit in Coolify; [project.md](project.md) and `CLAUDE.md` say the sites are self-hosted; `scripts/agent/smoke.mjs` and `scripts/agent/preview-e2e/` lose their Vercel share-link mode or say it only works while Vercel exists.
4. **Later, not blocking**: `.github/workflows/e2e-daily.yml`'s `admin_url` input only accepts Vercel previews, so per-PR e2e stops working once the projects are paused; the `VERCEL_AUTOMATION_BYPASS_SECRET` secret and code can go after the pause; upload limits sized for Vercel's 4.5 MB request cap (`apps/admin/utils/*/upload.ts`, `apps/website/app/api/profile/photo/route.ts`) could be relaxed, but nothing needs it.

### 3. Create the production applications (reversible, nothing live)

In the Coolify project `Le Bon Temperament`, create an environment `production` with two applications built from `main`, the same settings as staging ([DEPLOYMENT.md › Coolify applications](../../DEPLOYMENT.md#coolify-applications)), except:

- `APP_ENV=production` (build-time and runtime). Without it the member roster switches off and invitation links point at staging;
- **no** basic auth, **no** noindex;
- the website answers **both** `www.lebontemperament.com` and `lebontemperament.com` on the same application, with Coolify's www redirect **off** (the bare domain must serve `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` itself);
- the `.next/cache` volume, health check, watch paths and « Inject build args » off, as on staging;
- first on temporary `sslip.io` addresses only, auto-deploy **off** until cutover;
- **do not deploy** before the variables are pushed.

Then open the `env/targets.json` PR (step 2.1) and merge it into `dev`.

### 4. **Stop**: production variables

The owner, on his Mac, after `git pull` on `dev`: `npm run env:push -- coolify-production` (dry run, check the list), then the same with `--apply --prod`. Verify through the API that the names landed (never print values).

### 5. Test production on the temporary addresses (read-only)

Deploy both, then check **without writing anything** (they use the production database): public pages, sitemap, `llms.txt`, member login and the members area, admin login (no save), Partitions and `GET /api/documents`, the image optimiser, response headers, `x-real-ip` reaching the app. `node scripts/agent/smoke.mjs <website> <admin>` does most of it. A form, an admin save or a long sync is **not** tested here; they are checked on staging, which runs the same code.

Also check on staging, if not done yet, that a long admin route (user sync, Drive sync, `maxDuration` up to 300 s on Vercel) isn't cut by Traefik.

### 6. **Stop**: cutover evening

The owner chooses a quiet evening. That evening, in this order:

1. Merge the cutover PR into `dev` (after the owner has read the new legal texts), let staging deploy and the e2e run pass, then open the release PR `dev` → `main` (version bump per [release](release.md)). **Stop**: it waits for his « merge it ». Merging also redeploys Vercel production, which then shows the new legal texts for the hour before the DNS switch; that's expected, and it keeps the rollback current. Do the DNS switch the same evening.
2. Turn on auto-deploy from `main` on both production applications, deploy `main`, check them healthy on their temporary addresses.
3. Turn on Coolify's traffic analytics for the server (the setting the owner asked for). Check it exists under that name in 4.7.10.
4. **Stop**: the owner changes three records at Squarespace. Write the current values down in the conversation first. _Measured_ on 2026-11-30:

   | Record                 | Today (Vercel, the rollback value)          | New value                               |
   | ---------------------- | ------------------------------------------- | --------------------------------------- |
   | `lebontemperament.com` | A `216.150.1.1`                             | A and AAAA of the server, as for `dev.` |
   | `www`                  | CNAME `ca698e3a3a1f9f99.vercel-dns-016.com` | A and AAAA of the server                |
   | `admin`                | CNAME `94cbe123036e0cf2.vercel-dns-016.com` | A and AAAA of the server                |

   Check no other A or AAAA remains on those names. Then add the real domains to the applications in Coolify so Traefik gets the certificates (one minute or so once DNS answers).

5. Check right away: public pages on `www` and the bare domain (pages redirect to `www`, `/.well-known/*` served with 200 on the bare domain), member login and members area, admin login and **one** harmless save that refreshes the website (ask the owner which), the contact form once, app links, the app's `GET /api/documents` and Partitions, sitemap and `llms.txt`, Supabase and Google sign-in redirects, the cookie banner with GA4 only, certificates. Then runtime logs in Coolify for the first hour.
6. **Rollback** if anything is wrong: the owner puts the old DNS values back. The Vercel projects are untouched and still serve the last release.

### 7. After the move

1. Two clean weeks, then **Stop**: pause (not delete) the two Vercel projects, and remove `dev.` and `admin-dev.` from them. Ask before each.
2. Before the pause, a cheaper interim step the owner may want (**Stop**, it's his money): turn off Vercel's builds of `dev` and remove Speed Insights Plus once the analytics are gone.
3. Update the owner's shared memory (the project that started this keeps it) with what moved and when: tell the owner in your final message so he can pass it on.

## Known pitfalls

- **A build variable needs an `ARG`** in the app's Dockerfile, or the build doesn't see it. `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are read at build time.
- **Never test `VERCEL_ENV`** in new code: `isProductionDeploy()` from `@repo/domain/utils/deployEnv`.
- **Coolify's « Inject build args to Dockerfile » stays off.**
- **Basic auth applies only** once it is enabled and both username and password are stored, and after a redeploy.
- **The first Coolify install** failed on a package prompt during cloud-init (fixed in the set-up file with `DEBIAN_FRONTEND=noninteractive`); irrelevant unless the server is rebuilt.
- **New code merged into `dev`** builds on the server **and** on Vercel until Vercel stops building `dev`.
- **Production data**: the production applications read and write the production Supabase project. Nothing on the temporary addresses writes. See [safety](safety.md).
