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

The site is fully static: `pnpm build` writes plain HTML, CSS, images, audio and the RSS feed to `dist/`, and nothing runs on the server except nginx serving those files. It is built on your machine and uploaded to Dokploy (on Hetzner). Pushing to GitHub does **not** deploy.

```
your machine                                  Hetzner server (Dokploy)
────────────                                  ────────────────────────
src/  ──pnpm build──▶ dist/                   Dokploy unpacks the zip
                        │                        │
deploy/Dockerfile ──┐   │                        ▼
deploy/nginx.conf ──┼── zip ──upload (API)──▶ docker build (nginx:alpine + files)
deploy/security-…  ─┘                            │
                                                 ▼
                                             new container replaces the old one
                                                 │
                         https://kevinjanada.com ◀── Traefik (HTTPS, Let's Encrypt)
```

### One-time setup

1. **Dokploy app.** Project `kevinjanada.com`, application `kevinjanada-web`:
   - Source: **Drop** (zip upload)
   - Build type: **Dockerfile**, file `Dockerfile`, context `.`
   - Domains: `kevinjanada.com` and `www.kevinjanada.com`, HTTPS on, certificate **Let's Encrypt**, container port `80`
2. **DNS (Cloudflare).** `A` records for `kevinjanada.com` and `www` pointing at the Dokploy server, **DNS only** (grey cloud).
   Create the DNS records *before* adding the domains in Dokploy (see Troubleshooting).
3. **Deploy settings.** In Dokploy: Settings → Profile → API/CLI → Generate API key. Then create `.env.deploy` in the repo root (gitignored, never committed):

   ```bash
   cat > .env.deploy <<'ENV'
   DOKPLOY_URL=https://your-dokploy-dashboard.example
   DOKPLOY_API_KEY=your-key
   DOKPLOY_APP_ID=your-app-id
   ENV
   chmod 600 .env.deploy
   ```

   `DOKPLOY_URL` is the Dokploy dashboard address; it is kept out of the repo on purpose.

   The app id is in the Dokploy URL of the application, or from the API.

### Deploying a change

```bash
# 1. edit content or code, then commit
git add -A && git commit -m "..."

# 2. deploy (asks for confirmation; about 25 seconds)
./scripts/deploy.sh
```

What `scripts/deploy.sh` does, in order. Any failing step stops the deploy before anything is uploaded:

| Step | Command | Stops the deploy when… |
| --- | --- | --- |
| 1. Preflight | `GET /api/application.one` | `DOKPLOY_URL`, the API key or the app id is missing or wrong |
| 2. Install | `pnpm install --frozen-lockfile` | the lockfile is out of date |
| 3. Type check | `pnpm astro check` | there is a type error |
| 4. Tests | `pnpm vitest run` | a test fails |
| 5. Build | `pnpm build` with `PUBLIC_BUILD_ID=<commit>-<timestamp>` | the build fails |
| 6. Link check | `pnpm check:dist` | a page links to a missing page, image or audio file, or an old-URL redirect is missing |
| 7. Package | zip of `Dockerfile`, `nginx.conf`, `security-headers.conf` and `site/` (= `dist/`) | the zip is missing one of those |
| 8. Upload | `POST /api/application.dropDeployment` | Dokploy rejects the upload |
| 9. Wait | polls `GET /api/deployment.all` | the deployment ends in `error` (prints the last 100 log lines) or takes over 5 minutes |
| 10. Live check | loads `https://kevinjanada.com/` | the page does not contain this build's id (`<meta name="build">`) within a minute |

Options:

```bash
./scripts/deploy.sh --dry-run      # steps 1–7 only, print the upload request
./scripts/deploy.sh --yes          # skip the confirmation prompt
./scripts/deploy.sh --keep         # also save the zip under releases/ (gitignored)
./scripts/deploy.sh --skip-install # reuse node_modules
./scripts/deploy.sh --help         # all options and environment variables
```

### Rolling back

Deploy with `--keep` to save each zip, then redeploy an older one without rebuilding:

```bash
./scripts/deploy.sh --zip releases/site-20261211-152117.zip --yes
```

### What runs on the server

- `deploy/Dockerfile`: `nginx:1.29-alpine` plus the config and the built files. It only copies files, so the image builds in seconds.
- `deploy/nginx.conf`:
  - missing pages get Astro's `404.html` with status 404
  - `/blog` redirects to `/blog/` (one URL per page)
  - `/_astro/*` (hashed file names) is cached for a year; images and audio for a week; HTML is always revalidated, so a deploy shows up immediately
  - `.wav` files are served as `audio/wav`
  - `deploy/security-headers.conf` (`X-Content-Type-Options`, `Referrer-Policy`) is included in every `location`, because nginx drops server-level `add_header` lines in any location that sets its own
- Traefik (managed by Dokploy) terminates HTTPS and redirects `http://` to `https://`.

Why a Dockerfile instead of Dokploy's built-in "static" build type: the built-in type serves the files with its own nginx defaults, which can't be changed. The custom config is what gives real 404s, the trailing-slash redirect, the cache rules, the audio type and the headers.

Old Hugo URLs keep working: `/posts/<slug>/` redirects to `/blog/<slug>/`, and `/index.xml` serves the RSS feed.

### Troubleshooting

- **The browser shows a certificate warning ("TRAEFIK DEFAULT CERT").** Let's Encrypt has not issued the certificate. Traefik requests it once, when the domain is added. If DNS did not resolve yet at that moment, it does not retry on its own. Fix: in Dokploy, edit each domain, turn HTTPS off and save, then turn it back on with Let's Encrypt and save. The certificate arrives within a minute. Check with:

  ```bash
  echo | openssl s_client -connect kevinjanada.com:443 -servername kevinjanada.com 2>/dev/null | openssl x509 -noout -issuer
  ```

- **"live check failed".** The upload and deployment worked but the site did not serve the new build. Usually HTTPS (see above), or a cache in front of the site.
- **"authentication failed (HTTP 401)".** The API key in `.env.deploy` is wrong or was revoked.
- **"DOKPLOY_URL is not set".** Add the dashboard address to `.env.deploy`.
- **The build or type check fails.** The script prints the full error output. Reproduce locally with `pnpm astro check` or `pnpm build`.
- **`check:dist` reports problems.** Each line names the page and the broken link. Fix the link or add the missing file under `public/` or next to the Markdown file.
