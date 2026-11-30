# Deploying to Cloudflare Pages

The app deploys as a Cloudflare Pages project with Pages Functions. Nothing secret lives in the repository: no account id, no API token. The owner connects the repository once in the Cloudflare dashboard, and every push to `main` deploys after that.

## What the repository provides

| File | What it does |
| --- | --- |
| `wrangler.toml` | Project name `lakers`, build output `dist`, compatibility date |
| `public/_headers` | Security headers on every response; no-cache for `index.html`, a year's cache for hashed bundles |
| `public/manifest.webmanifest`, `public/icons/` | The installable app's name, colours and purple-and-gold icons |
| `functions/` | The cached data API, once the data-layer ticket adds it |

Check the build locally first:

```sh
npm ci
npm run build
npx wrangler pages dev dist
```

The last command serves `dist/` (and `functions/`, once present) at `http://localhost:8788`.

## Connect the repository (once, in the dashboard)

1. Sign in to the Cloudflare dashboard and open **Workers & Pages**.
2. Choose **Create**, then the **Pages** tab, then **Connect to Git**.
3. Authorise the Cloudflare GitHub app for the `openwizdev` organisation if asked, and pick the `openwizdev/lakers` repository.
4. Set up the build:
   - **Project name:** `lakers`
   - **Production branch:** `main`
   - **Framework preset:** None (or Vite)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** leave empty (the repository root)
5. Under **Environment variables**, add `NODE_VERSION` = `24.22.1` for Production and Preview, so Pages builds on the same Node as CI. No other variable and no secret is needed: the data sources are free and keyless.
6. Choose **Save and Deploy**. The first deploy appears at `https://lakers.pages.dev` (or a suffixed name if `lakers` is taken; use that name below).
7. Optional: under **Settings → Builds → Branch control**, keep preview deployments for pull requests on, so each pull request gets its own preview address.

## Add the custom domain

1. In the `lakers` Pages project, open **Custom domains** and choose **Set up a custom domain**.
2. Enter `lakers.openwiz.dev` and continue.
3. If `openwiz.dev` is a zone on the same Cloudflare account, Cloudflare offers to add the record itself: accept it. Otherwise add this record at the DNS provider for `openwiz.dev`:

   | Type | Name | Target | Proxy |
   | --- | --- | --- | --- |
   | `CNAME` | `lakers` | `lakers.pages.dev` (the project's `*.pages.dev` address) | Proxied (orange cloud) when the zone is on Cloudflare |

4. Wait for the domain's status to show **Active**; Cloudflare issues the certificate itself. Then open `https://lakers.openwiz.dev`.

Changing DNS or the hosting account is the owner's call (see the approval rules in `docs/agents/fleet.md`); agents prepare these notes and never make the change.

## After it is live

- Every push to `main` deploys to production; a failed build leaves the last good deploy in place.
- To roll back, open **Deployments**, pick an earlier one and choose **Rollback to this deployment**.
