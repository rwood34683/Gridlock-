# Gridlock web app

Checked 2026-12-31 UTC for [app.gridlockpb.com](https://app.gridlockpb.com/). The [source repository](https://github.com/rwood34683/Gridlock-) is public. Releases come from reviewed commits on `main` and require a separate publish step.

**First issue to check — account service.** The app returned HTTP 200, but its configured Supabase hostname returned NXDOMAIN from both Google and Cloudflare DNS during this review. The app can load while new accounts, fresh online sign-ins, password resets, access checks and sync fail. Check the project's status and URL in Supabase before testing those flows. The cause is **not found in code**. No accounts were created or modified.

## What is running?

| Evidence | Finding |
| --- | --- |
| Public app | The HTML matched [`42d52da` on main](https://github.com/rwood34683/Gridlock-/commit/42d52da69df34458ca0d9302bf5dcfac298c3b5d) after normalizing line endings and removing the two cloud build script tags and Cloudflare's injected script. The served cloud adapter matched the repository too. This identifies matching source, not a deployment record for every file. |
| GitHub | [`0046036`](https://github.com/rwood34683/Gridlock-/commit/00460369fb39d43a29fd3918a35cad59f310bd84) was the tip of `main` at review. Its [UI differs from the live version](https://github.com/rwood34683/Gridlock-/compare/42d52da...0046036), including navigation and layout changes. |
| Hosting | Sites reports **Gridlock Staging**, hosted on **Cloudflare**, with the live URL above. Despite its name, this project serves production. |

## Accounts, teams and subscriptions

The live build and repository point to Supabase **gridlock-staging** at [https://tldgxtrvbzlnydlysdln.supabase.co](https://tldgxtrvbzlnydlysdln.supabase.co).

- **Accounts** use Supabase Auth. The app caches a salted password hash on the device for offline sign-in.
- **Teams and rosters** live in the coach's season on the device. Optional League sync stores a current season payload per owner in Supabase Postgres `public.seasons`. A separate shared team membership table in the reviewed app was **not found in code**.
- **Access** comes from per-user plan and expiry rows in `public.entitlements` and, when a store is connected, the device's `S.billing` cache. An entitlement can be an admin grant. A live web subscription processor or recurring charge record was **not found in code**.

See [cloud adapter](native/gridlock-cloud.js), [season and access SQL](supabase/migrations/202610300001_safe_season_sync.sql) and [server notes](docs/SERVER.md).

## Sign-up and guest access

**There is no guest mode for Coach.** Choose **Create your account**, enter an email and a password of at least six characters, then submit. The cloud adapter calls Supabase Auth. An unreachable server blocks new cloud accounts. A previously authenticated user can still sign in locally on that device during an outage. A class link such as `?c=CODE` opens only the participant join sheet.

The [project setup](docs/CLOUD-AUTH-SETUP.md) specifies **email confirmation required**. If signup returns no session, the app tells the user to confirm by email and sign in. If Supabase returns a session immediately, the app accepts it. The current [Supabase confirmation setting](https://supabase.com/docs/guides/auth/general-configuration) is **not found in code** and could not be verified live during the DNS failure.

See [entry and form](https://github.com/rwood34683/Gridlock-/blob/42d52da/web/index.html#L12869-L12972), [doAuth](https://github.com/rwood34683/Gridlock-/blob/42d52da/web/index.html#L13290-L13366) and [signup and callbacks](native/gridlock-cloud.js#L250-L310).

## Plans and payment

**The live web app has no active purchase wall.** Account sign-in is still required. The served HTML sets `BILLING_LIVE` to false and the web build loads no billing adapter. With billing off, `planOf()` gives ordinary users Program access. Staff can preview Free. These are the listed prices, not verified live offers.

| Plan | Listed price (USD) | Access when billing is enabled |
| --- | --- | --- |
| Free | $0 | Playbook, Tally and the current match, Sightlines, Walk, Movement, bunker stats, roster, Lineups, Codes, Messages and backup export. |
| Team | $14.99/month or $99/season, renewing annually for the season plan | Free plus Scout, player Cards, Rep drills, Assess, Reports, opponent prep and reopening older matches. The plan page advertises three phones. Device-limit enforcement was **not found in code** on main. |
| Event pass | $25 for one event weekend | Team access through the store entitlement. The adapter relies on the supplied expiry. A weekend cutoff enforced by the client was **not found in code**. |
| Program | $49/month or $399/season in [the pricing notes](docs/PAYWALL.md) | Includes Team by plan rank. Program-only gates and a Program purchase button were **not found in code**. |

The [plan page](https://github.com/rwood34683/Gridlock-/blob/42d52da/web/index.html#L19704-L19758) and [paywall logic](https://github.com/rwood34683/Gridlock-/blob/42d52da/web/index.html#L19880-L19940) are in `web/index.html`. Search for `PAID`, `billingLive`, `gateKey`, `entitled` and `buyPlan`. The [RevenueCat adapter](native/gridlock-billing.js) is a reference for native Apple and Google purchases. [Stripe checkout PR #325](https://github.com/rwood34683/Gridlock-/pull/325) was still a draft. Its proposed terms are not live pricing.

## How changes reach the web

1. Open a pull request against `main`, pass [CI](.github/workflows/check.yml) and merge the reviewed change.
2. From a clean checkout of the approved main commit, run `npm ci` and `npm run cloud:build` with the intended Supabase project and callback URL. [The builder](scripts/cloud-build.js) combines `web/`, public configuration and the cloud adapter in `dist/cloud/`.
3. Follow [the release runbook](docs/LIVE-REBUILD.md). Copy the build into the existing Sites project's static root, preserving admin files, domain, routes and audience. Review, publish a Sites version, verify the live URL and record the version for rollback.

A GitHub push alone does not update this domain. The manual [GitHub Pages workflow](.github/workflows/site.yml) and the marketing site at `gridlockpb.com` are separate.

## Phone app

This repository's [iOS and Android Capacitor builds](scripts/native-cloud.js) package the same web UI. Cloud builds using the same Supabase project share the login and account grants. To share season data, enable League sync and choose **Use my saved season** on the second device. Conflicting edits require a choice. The ordinary offline build uses device-local accounts. See [device sync](docs/ACCOUNT-DEVICE-SYNC.md).

A link to a separate repository named `gridlock-mobile` was **not found in code**. The exact GitHub path under this owner was unavailable during review. Sharing with a separate app by that name remains unverified.

## Private staging

A second, independently deployed development site was **not found in code**. Both resources named “staging” above are used by the live app. [Beta builds](docs/BETA.md) add a watermark and expiry, which do not restrict who can reach a URL.

**Recommendation only.** Give a separate preview build its own hostname and test Supabase project, with test data and an exact staging callback. Put [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/) in front of every route. Allow only the owner's and designated collaborator's two exact email addresses. Give the Gridlock bot its own [Service Auth token](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/) in its secret store. Deny everyone else and disable or protect any alternate hostnames. Verify both people and the bot can enter and an anonymous visitor cannot. Keep the identities and credentials out of this public repository.

## Open work and embedded data

- **Account service** — resolve the DNS issue above, then verify confirmation, sign-in, reset and two-device sync. No end-to-end success is claimed here.
- **Billing** — confirm pricing and duration, enforce pass expiry and device limits, and test purchase, restore and revocation before enabling sales. The reference adapter treats a missing expiry as non-expiring.
- **Phone sign-in** — the checked-in [Apple](site/.well-known/apple-app-site-association) and [Android](site/.well-known/assetlinks.json) association lists are empty. Verify the signed app identities and hosted files before relying on cross-device password suggestions.
- **Unmerged work** at review included [Google and Apple sign-in](https://github.com/rwood34683/Gridlock-/pull/289), [Player accounts, MFA and device access](https://github.com/rwood34683/Gridlock-/pull/352), [Playbook jump routes](https://github.com/rwood34683/Gridlock-/pull/361) and [release channel notes](https://github.com/rwood34683/Gridlock-/pull/285).
- **Pod hunt** — [practice is prepared](docs/POD-HUNT.md). A prize round needs separate configuration and rules.
- **Demo data** — [scripts/seed.js](scripts/seed.js) supplies a demo coach, roster, opponent notes, score and match records to screenshot and store asset scripts. It is outside the web startup path. The [bundled World Cup directory](docs/WORLD-CUP-DATA.md) and [schedule/import data](docs/WORLD-CUP-HANDOFF.md) are dated event snapshots. They do not update from a live event feed.
