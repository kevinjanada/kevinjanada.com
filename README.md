# kevinjanada.com

Portfolio and blog of Kevin Janada. Static site built with Astro, Tailwind CSS v4 and a few shadcn/ui primitives (rendered at build time, no client JavaScript). Visual direction: "Court posters" — flat poster shapes, off-white paper, Space Grotesk + Inter.

## Commands

```bash
pnpm install
pnpm dev            # http://localhost:4321
pnpm test           # unit and component tests (Vitest + Astro container API)
pnpm astro check    # type check
pnpm build          # static site in dist/
pnpm check:dist     # broken internal links, missing media, old-URL redirects
./scripts/deploy.sh # build, check, zip and upload to Dokploy (see below)
```

## Content

### Add or edit a project

Projects are Markdown files in `src/content/projects/`. The front matter is validated (see `src/content.config.ts`):

```yaml
title: merp
summary: One line shown on the card and at the top of the page.
order: 3                  # position on the landing page
poster: blocks            # ledger | court | blocks
color: mustard            # blue | court | mustard | clay
caption: E R P            # spaced caption printed on the poster
stack: [FastAPI, PostgreSQL]
repo: https://github.com/kevinjanada/merp
live: https://example.com # optional, adds a LIVE button
year: 2026
role: Solo — full stack   # optional
hero: ./images/merp.png   # optional, replaces the poster on the project page
```

The body below the front matter is the project description.

### Swap a placeholder hero for a real screenshot

Put the image next to the project file (for example `src/content/projects/images/merp.png`) and add one line: `hero: ./images/merp.png`. Astro resizes it at build time.

### Write a blog post

Add `src/content/blog/<slug>.md`:

```yaml
---
title: My post
date: 2026-12-11
summary: One sentence for the list page and RSS.
draft: false   # true keeps it off the built site, RSS and sitemap
---
```

Images: put them in `src/content/blog/images/` and write `![Alt text](./images/file.png "Caption")`. A paragraph holding only an image becomes a `<figure>` with the title (or alt) as caption. Audio: put files in `public/audio/` and write `<audio controls preload="none" src="/audio/file.wav"></audio>`.

## Deploy

The site runs on Dokploy (Hetzner) as app `kevinjanada-web` in project `kevinjanada.com`, using the **Drop** source with the **Dockerfile** build type. `scripts/deploy.sh` installs, type-checks, tests, builds, runs `check:dist`, then zips `deploy/Dockerfile`, `deploy/nginx.conf` and `dist/` (as `site/`), uploads it, waits for the deployment and checks that the live page carries this build's id (`<meta name="build">`).

One-time setup: `.env.deploy` (gitignored, mode 600) holds `DOKPLOY_API_KEY` and `DOKPLOY_APP_ID`. It currently sources the key from `~/projects/cerdaslabs.id/.env.deploy` (same Dokploy instance).

```bash
./scripts/deploy.sh --dry-run   # build and zip only
./scripts/deploy.sh             # asks before uploading
./scripts/deploy.sh --keep      # also saves the zip under releases/ for rollbacks
./scripts/deploy.sh --zip releases/site-….zip --yes   # redeploy an old build
```

DNS: `kevinjanada.com` and `www` are A records on Cloudflare (DNS only) pointing at the Dokploy server. nginx serves Astro's `404.html` with status 404, caches `/_astro/*` forever and sends HTML with `no-cache`.

Old Hugo URLs keep working: `/posts/<slug>/` redirects to `/blog/<slug>/`, and `/index.xml` serves the RSS feed.
