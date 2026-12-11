# kevinjanada.com: Astro portfolio and blog, design

Date: 2026-12-11
Status: approved 2026-12-11

## Intent

Kevin is job hunting for remote React/Next.js and full-stack roles. He needs a
portfolio site that a recruiter or hiring engineer can skim in under a minute:
who he is, what he has built, and where the code lives. A blog follows, seeded
with the two posts from the current Hugo site. The site replaces the Hugo
PaperMod site at kevinjanada.com.

The site is also a work sample in itself: it should be clean, fast, accessible
and built the way a good frontend engineer would build it.

## Goals

- Landing page: hero (name, "💻 Software, 🎾 Tennis, ☕ Coffee", links to
  GitHub, Instagram, Threads, TikTok, and an email link), then three project cards: LedgerLens,
  Tennis Line Caller, merp.
- Project detail page per project: title, hero image, description, tech stack,
  GitHub repository link.
- Blog: list page and post pages, posts written in Markdown (`.md`).
- Migrate the two Hugo posts with all their images and audio.
- Static output deployed to the same place as today.

## Non-goals (for now)

- About page content beyond a stub (the nav link can wait or point to the hero).
- Comments, search, analytics, newsletter, dark mode, i18n.
- A CMS. Content is files in the repo.

## Anti-goals

- Slow or janky: no client-side JavaScript framework shipped for static
  content. Lighthouse performance and accessibility should be 95+.
- Template look: it must not read as a stock developer theme.
- Broken migrated posts: a missing image or audio file in a migrated post is a
  failure even if the build passes.

## Visual direction (chosen): A · Court posters

Mockups: https://claude.ai/artifact/43NAT8xCN1c992cevDrBg3 (boards "A · Court
posters" and "A · Court posters — mobile").

- Off-white ground `#F2EEE5`, ink `#161616`, muted text `#4A4740`.
- Poster colors: blue `#2340A8`, court green `#3F7D3A`, mustard `#E3A21A`,
  clay orange `#D9542B`, ball yellow `#E8DF4A`.
- Type: Space Grotesk (headings), Inter (body). Small uppercase labels with
  wide letter spacing (0.2–0.3em).
- Flat shapes only: no gradients, shadows, rounded cards or emoji icons
  (the emoji in Kevin's tagline are his copy and stay).
- Each project has a flat SVG poster (shape + color + spaced caption such as
  `T E N N I S`). Posters are used on cards and as the fallback hero.
- Hairline rules (1.5px ink) separate sections; buttons are outlined rectangles.

### Project detail page (no mockup yet)

The first step of the build plan is a desktop and mobile mockup of this page,
added to the same canvas; Kevin approves it before the page is built. Landing
page, blog and migration work do not wait on it.

```
KJ                                   WORK  ABOUT  BLOG
← ALL WORK
02 / 03 — TENNIS
Tennis Line Caller                     (Space Grotesk, ~80px desktop)
One-line summary
[ VIEW ON GITHUB ↗ ]   [ LIVE ↗ ] (only if a live URL exists)

┌──────────────── hero image (screenshot/photo) ───────────────┐
│ falls back to the project's poster when no image is set      │
└──────────────────────────────────────────────────────────────┘

ABOUT THE PROJECT            | STACK
Markdown body (problem,      | NEXT.JS
what it does, what was hard, | TYPESCRIPT
what I learned)              | SHADCN
                             | ROLE / YEAR
─────────────────────────────────────────────────────────────
NEXT PROJECT → merp          (poster thumbnail)
```

On mobile the stack column moves above the body.

### Blog pages

Blog list: label row "WRITING", posts as rows (date, title, one-line summary),
newest first. Post page: narrow reading column (~680px), Inter 17–18px body,
Space Grotesk headings, code blocks with a light Shiki theme on a slightly
darker paper tone, figures with small spaced captions.

## Approaches considered

1. **Astro, content collections, Markdown, shadcn for a few primitives
   (chosen by Kevin).** Static HTML, zero JS by default, Markdown with typed
   front matter. shadcn components are React; they render to static HTML at
   build time with no hydration.
2. Next.js static export: closer to Kevin's target job stack, but heavier for a
   content site and needs more config to ship zero JS.
3. Keep Hugo with a custom theme: no new stack, but Go templates are not
   something recruiters for React roles care about, and the theme would be
   rebuilt from scratch anyway.

## Decisions

- **Framework:** latest stable Astro, TypeScript strict, pnpm.
- **Styling:** Tailwind CSS v4 (required by shadcn), design tokens from the
  palette above as CSS variables / Tailwind theme. shadcn set up via its Astro
  guide with `@astrojs/react`. Use shadcn only where it earns its place
  (Button, Badge, Separator are likely); never with `client:*` hydration unless
  a component truly needs interactivity.
- **Content:** two Astro content collections, both Markdown:
  - `projects` — front matter: `title`, `summary`, `order`, `poster`
    (`ledger` | `court` | `blocks`), `color`, `caption`, `hero` (optional
    image), `stack` (string[]), `repo` (URL), `live` (optional URL), `year`,
    `role` (optional). Body = the description.
  - `blog` — front matter: `title`, `date`, `summary`, `draft`, `tags`
    (optional). Validated with Zod schemas.
- **Routes:** `/`, `/work/[slug]/`, `/blog/`, `/blog/[slug]/`, `/rss.xml`,
  `/404`. Old Hugo post URLs (`/posts/<slug>/`) must keep working: generate
  redirect pages or keep the same slugs under `/posts/`. Builder's call which,
  but no old link may 404.
- **Posts migration:**
  - Convert TOML front matter (`+++`) to YAML and add a `summary`.
  - `{{< figure src caption >}}` → Markdown image with alt text, rendered as
    `<figure>` with caption via a small rehype plugin (use the image title
    or alt as the caption). No MDX components: posts stay plain `.md`.
  - `{{< audio src >}}` → inline `<audio controls src="…">` HTML in the
    Markdown (valid in `.md`).
  - Media source of truth: Hugo's `static/` is incomplete (one image); the
    full set lives in the untracked `public/` build output (`public/images/*`,
    `public/audio/bird-breaker/*`). Copy from there. Every image and audio
    file the two posts reference exists in `public/`.
  - Images move next to their posts or into `src/assets` so Astro optimizes
    them; audio goes to `public/audio/`.
- **Contact:** email `kevin.janada@gmail.com` as a `mailto:` link: a fifth
  outlined button in the hero (labelled `EMAIL ↗` or similar) and again in the
  footer. On mobile the hero buttons go from a 2×2 grid to a layout that fits
  five (email full width is fine).
- **Social links:** GitHub `https://github.com/kevinjanada`, Instagram
  `https://instagram.com/janada.kev`, Threads `https://www.threads.com/@janada.kev`,
  TikTok `https://www.tiktok.com/@janada.kev`. YouTube and Ko-fi from the old
  site are dropped, as is the Ko-fi floating widget.
- **SEO and sharing:** per-page title/description, canonical URL
  `https://kevinjanada.com`, Open Graph image per project (the poster rendered
  to PNG is fine), `@astrojs/sitemap`, RSS for the blog.
- **Accessibility:** semantic landmarks, real links, visible focus styles,
  44px touch targets, 4.5:1 text contrast, SVG posters with `role="img"` and
  labels, `prefers-reduced-motion` respected if any motion is added.
- **Repo:** same folder `~/projects/kevinjanada.com`. It is a git repo with no
  commits and no remote. First commit the Hugo site as-is (snapshot, so nothing
  is lost), then replace it with Astro on a branch. Pushing to GitHub is
  Kevin's call.
- **Hero images:** placeholders for now (Kevin's call). Ship each project with
  its poster as the hero and leave `hero` empty; swapping in a real screenshot
  later must only need the file plus one front-matter line.
- **Tennis Line Caller facts** (from the repo's README, 2026-12-11): electronic
  line calling for tennis. Six Raspberry Pi Zero 2 W global-shutter cameras
  stream H.264 over RTP to a central computer that records synced video,
  detects the ball (YOLO), finds bounces and calls IN or OUT. Calling runs
  offline on recorded takes today; live calling is next. Stack: Python,
  OpenCV, Ultralytics YOLO / PyTorch, C++ with libcamera on the Pis,
  GStreamer, FastAPI + SQLAlchemy, React + TypeScript + Vite web app.
- **Repositories:** LedgerLens `github.com/kevinjanada/ledgerlens`, merp `github.com/kevinjanada/merp`, Tennis Line Caller
  `github.com/gilatennis/tennis-line-caller` (public, under Kevin's
  gilatennis org, not a fork). `repo` stays required.
- **Deploy (changed 2026-12-11):** Dokploy on Hetzner, built locally and uploaded with the Drop provider (see plan Task 10). The T430 notes below are superseded.
- **Deploy (original):** keep building locally and shipping over SSH to the T430, but
  `dist/` replaces the web root instead of unpacking on top of it.
  `/var/www/html/` holds only the old Hugo build (checked 2026-12-11), so the
  script: uploads to a new folder, moves the old root aside as a dated backup,
  swaps the new one in, fixes ownership. Old Hugo files must not stay live.
- **Old URLs:** use Astro's `redirects` config (static redirect pages, no server
  config needed) for `/posts/<slug>/` → `/blog/<slug>/`, `/posts/` → `/blog/`
  and `/index.xml` → `/rss.xml`. `/tags/`, `/categories/`, `/page/` may 404.

## Content still needed from Kevin

- Real screenshots or photos per project (placeholders until then).
- Description text per project: the builder drafts from each repo's README
  for Kevin to edit.
- Live URLs, if any (LedgerLens README says "coming soon").

## Left to the builder

- Folder layout, component breakdown, which shadcn components to add.
- Exact Tailwind config and font loading (self-hosted via Fontsource
  preferred over Google Fonts CDN).
- Redirect mechanism for old post URLs.
- How the poster SVGs are parameterized (one component with a `variant`, or
  one component per poster).
- Testing approach: at minimum a build check, a link checker over `dist/`, and
  a Lighthouse run on `/` and one project page.
