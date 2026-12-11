# kevinjanada.com Astro Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Hugo site in `~/projects/kevinjanada.com` with a static Astro portfolio + blog in the "Court posters" style, migrate the two Hugo posts, and ship it to the T430 the same way as today.

**Architecture:** Astro static output with two Markdown content collections (`projects`, `blog`). Pages are `.astro`; posters are one parameterized SVG `.astro` component; shadcn React primitives render at build time only (no `client:*`). A Node script checks `dist/` for broken internal links and missing media; Vitest + Astro's container API test components and helpers.

**Tech Stack:** Astro (latest stable), TypeScript strict, pnpm 10, Tailwind CSS v4 (`@tailwindcss/vite`), `@astrojs/react` + shadcn/ui, `@astrojs/sitemap`, `@astrojs/rss`, Fontsource (Space Grotesk, Inter), Shiki (Astro built-in), `sharp` (OG PNGs), Vitest.

**Spec:** `docs/superpowers/specs/2026-12-11-astro-portfolio-design.md`

## Global Constraints

- Colors: ground `#F2EEE5`, ink `#161616`, muted `#4A4740`; posters blue `#2340A8`, court green `#3F7D3A`, mustard `#E3A21A`, clay orange `#D9542B`, ball yellow `#E8DF4A`.
- Type: Space Grotesk headings, Inter body, self-hosted via Fontsource. Labels uppercase, letter-spacing 0.2–0.3em.
- Flat only: no gradients, shadows, rounded cards, emoji icons (tagline emoji stay). Rules 1.5px ink. Buttons outlined rectangles.
- No `client:*` directive anywhere unless a component truly needs interactivity (none in this plan).
- Hero copy exactly: `Kevin Janada` and `💻 Software, 🎾 Tennis, ☕ Coffee`.
- Links: GitHub `https://github.com/kevinjanada`, Instagram `https://instagram.com/janada.kev`, Threads `https://www.threads.com/@janada.kev`, TikTok `https://www.tiktok.com/@janada.kev`, email `mailto:kevin.janada@gmail.com`. No YouTube, Ko-fi or Ko-fi widget.
- Repos: `https://github.com/kevinjanada/ledgerlens`, `https://github.com/gilatennis/tennis-line-caller`, `https://github.com/kevinjanada/merp`.
- `site: "https://kevinjanada.com"`, `trailingSlash: "always"`.
- Routes: `/`, `/work/[slug]/`, `/blog/`, `/blog/[slug]/`, `/rss.xml`, `/404`. Redirects `/posts/<slug>/` → `/blog/<slug>/`, `/posts/` → `/blog/`, `/index.xml` → `/rss.xml`.
- Posts stay plain `.md` (no MDX). Accessibility: landmarks, visible focus, 44px touch targets, 4.5:1 contrast, posters `role="img"` + `aria-label`.
- Lighthouse performance and accessibility ≥ 95 on `/` and one `/work/` page.
- Commit only on the `astro` branch; never push; never run the real deploy without Kevin's explicit go.

## Review Focus

1. **Old links:** `/posts/basic-fmod-unity-integration/` and `/posts/cpp-wav-digital-sound-representation/` (bookmarked, indexed) must land on the new post, not 404. → Task 8 dist check asserts the redirect pages exist and point to `/blog/<slug>/`.
2. **Narrow phones (390px):** long titles ("Tennis Line Caller" at display size) and long stack lists must wrap with no horizontal scroll. → Task 4 and 6 verification step at 390px checks `document.documentElement.scrollWidth <= 390`.
3. **Drafts:** a post with `draft: true` must not appear on `/blog/`, in RSS, sitemap, or as a route. → Task 7 helper test `publishedPosts` excludes drafts; dist check asserts no draft route.
4. **Real screenshot swap:** setting `hero:` on a project must show the image instead of the poster with only the file + one line. → Task 6 container test renders the hero image when `hero` is given.
5. **Migrated media:** any `<img src>` / `<audio src>` in built posts pointing at a missing file. → Task 8 dist check fails on missing local `src`/`href`.

---

### Task 0: Snapshot Hugo and branch

**Files:** none created; git only.

- [ ] **Step 1:** In `~/projects/kevinjanada.com`, inspect `git status`. The index has odd entries (`AD hugo-PaperMod`, staged `themes/PaperMod` submodule). Run `git rm --cached -q hugo-PaperMod 2>/dev/null || true`. Add a `.gitignore` with `public/`, `resources/`, `.hugo_build.lock`, `.DS_Store`, `node_modules/`, `dist/`, `.astro/`.
- [ ] **Step 2:** `git add -A && git commit -m "chore: snapshot Hugo site before Astro rewrite"`. Expected: a commit on `main` containing `hugo.yml`, `content/`, `layouts/`, `static/`, `deploy.sh`, `docs/`.
- [ ] **Step 3:** Copy the media the posts need out of untracked `public/` into a holding folder that survives the rewrite: `mkdir -p .migrate && cp -R public/images public/audio .migrate/`. Add `.migrate/` to `.gitignore`. Verify `ls .migrate/images | wc -l` → 23 and `ls .migrate/audio/bird-breaker` lists `birds.wav`.
- [ ] **Step 4:** `git switch -c astro`.

### Task 1: Scaffold Astro, Tailwind, shadcn, fonts, base layout

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `components.json`, `src/styles/global.css`, `src/lib/utils.ts`, `src/lib/site.ts`, `src/layouts/Base.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/components/ui/button.tsx`, `src/components/ui/badge.tsx`, `src/pages/index.astro` (placeholder), `tests/site.test.ts`
- Delete (git rm): `hugo.yml`, `archetypes/`, `assets/`, `data/`, `i18n/`, `layouts/`, `static/`, `themes/`, `.gitmodules`. Keep `content/posts/` until Task 8.

**Interfaces:**
- Produces: `src/lib/site.ts` exports `SITE = { title: "Kevin Janada", url: "https://kevinjanada.com", tagline: "💻 Software, 🎾 Tennis, ☕ Coffee", email: "kevin.janada@gmail.com" }` and `SOCIAL_LINKS: { label: "GitHub" | "Instagram" | "Threads" | "TikTok" | "Email"; href: string }[]` in that order with the Global Constraints URLs.
- Produces: `Base.astro` props `{ title: string; description: string; ogImage?: string }`; renders `<html lang="en">`, head meta (title, description, canonical from `Astro.url` + `SITE.url`, `og:title`, `og:description`, `og:image` absolute), skip link to `#main`, `<Header/>`, `<main id="main"><slot/></main>`, `<Footer/>`.
- Produces: Tailwind theme tokens in `global.css` `@theme`: `--color-paper`, `--color-ink`, `--color-muted`, `--color-blue`, `--color-court`, `--color-mustard`, `--color-clay`, `--color-ball`, `--font-display` (Space Grotesk), `--font-body` (Inter). Utility class `.label` = uppercase, `letter-spacing: 0.24em`, 12px.

- [ ] **Step 1:** Upgrade pnpm (`npm i -g pnpm@10`; verify `pnpm -v` starts with 10). Scaffold Astro in the repo root (`pnpm create astro@latest . --template minimal --typescript strict --install --no-git`). Add `pnpm astro add react tailwind sitemap --yes`, then `pnpm add @astrojs/rss @fontsource-variable/space-grotesk @fontsource-variable/inter sharp` and `pnpm add -D vitest`.
- [ ] **Step 2:** Init shadcn per its Astro guide (`pnpm dlx shadcn@latest init`, alias `@/*` → `src/*`), then `pnpm dlx shadcn@latest add button badge`. Restyle the variants so default Button is a 1.5px ink outline, square corners, no shadow; Badge is uppercase label text with a hairline border.
- [ ] **Step 3: Write the failing test** `tests/site.test.ts`:

```ts
import { SITE, SOCIAL_LINKS } from "../src/lib/site";
test("social links in order with exact hrefs", () => {
  expect(SOCIAL_LINKS.map((l) => l.label)).toEqual(["GitHub", "Instagram", "Threads", "TikTok", "Email"]);
  expect(SOCIAL_LINKS.at(-1)!.href).toBe("mailto:kevin.janada@gmail.com");
  expect(SOCIAL_LINKS[2].href).toBe("https://www.threads.com/@janada.kev");
});
test("tagline copy is exact", () => expect(SITE.tagline).toBe("💻 Software, 🎾 Tennis, ☕ Coffee"));
```

- [ ] **Step 4:** `pnpm vitest run` → FAIL (module not found). Implement `site.ts`, `global.css` tokens + Fontsource imports, `Base`, `Header` (`KJ` mark left; `WORK` → `/#work`, `BLOG` → `/blog/` right; `ABOUT` → `/#top` per non-goal), `Footer` (email link, social links, `© <year> Kevin Janada`). Set `astro.config.mjs`: `site`, `trailingSlash: "always"`, integrations react + sitemap, Tailwind vite plugin, `markdown.shikiConfig.theme: "github-light"`.
- [ ] **Step 5:** `pnpm vitest run` → PASS; `pnpm astro check && pnpm build` → 0 errors, `dist/index.html` exists, `grep -c "client:" -r src` → 0.
- [ ] **Step 6:** Commit `feat: scaffold Astro with Tailwind, shadcn and base layout`.

### Task 2: Project content collection

**Files:**
- Create: `src/content.config.ts`, `src/content/projects/ledgerlens.md`, `src/content/projects/tennis-line-caller.md`, `src/content/projects/merp.md`, `src/lib/projects.ts`, `tests/projects.test.ts`

**Interfaces:**
- Produces: collection `projects` (glob loader, `src/content/projects/*.md`), schema `{ title: string; summary: string; order: number; poster: "ledger" | "court" | "blocks"; color: "blue" | "court" | "mustard" | "clay"; caption: string; hero?: image(); stack: string[] (min 1); repo: url; live?: url; year: number; role?: string }`.
- Produces: `src/lib/projects.ts`: `sortProjects<T extends { data: { order: number } }>(items: T[]): T[]` (ascending order) and `nextProject<T>(sorted: T[], index: number): T` (wraps to first).

- [ ] **Step 1: Failing test** `tests/projects.test.ts`: `sortProjects` on orders `[3,1,2]` returns `[1,2,3]`; `nextProject(list, 2)` returns `list[0]`; `nextProject(list, 0)` returns `list[1]`.
- [ ] **Step 2:** `pnpm vitest run tests/projects.test.ts` → FAIL. Implement `projects.ts` and the schema.
- [ ] **Step 3:** Write the three Markdown files. Front matter values: LedgerLens order 1, poster `ledger`, color `blue`, caption `L E D G E R`; Tennis Line Caller order 2, `court`, `court`, `T E N N I S`, stack `[Python, OpenCV, YOLO / PyTorch, C++ / libcamera, GStreamer, FastAPI, React + TypeScript]`; merp order 3, `blocks`, `mustard`, `S T O C K`. Repos from Global Constraints. No `hero`, no `live`. Bodies: draft 3–5 short paragraphs each (problem, what it does, what was hard, what I learned) from each repo's README (`~/projects/ledgerlens`, `~/projects/mini-erp`, tennis from the design doc's facts); read the repos for LedgerLens and merp stacks. Mark each body with an HTML comment `<!-- draft: Kevin to edit -->`.
- [ ] **Step 4:** `pnpm vitest run && pnpm astro sync && pnpm build` → PASS. Temporarily set one `repo` to `not-a-url`, confirm the build fails with a Zod error, revert.
- [ ] **Step 5:** Commit `feat: add projects collection with three projects`.

### Task 3: Poster component

**Files:**
- Create: `src/lib/poster-svg.ts`, `src/components/Poster.astro`, `tests/poster.test.ts`

**Interfaces:**
- Produces: `posterSvg(opts: { variant; color; caption: string; label: string }): string` in `src/lib/poster-svg.ts` (shapes live only here; Task 9 reuses it for OG PNGs). `Poster.astro` props `{ variant: "ledger" | "court" | "blocks" | "hero"; color: "blue" | "court" | "mustard" | "clay"; caption: string; label: string; class?: string }`. Renders one `<svg viewBox="0 0 300 400" role="img" aria-label={label}>` (portrait 3:4) with a `<title>`; the caption in spaced uppercase near the bottom. Shapes as in mockup A: `ledger` = horizontal ledger lines + large lens circle; `court` = top-down court lines in white on green with a ball-yellow ball on a line; `blocks` = stacked rectangles + clay circle; `hero` = clay field, court lines, ball. Only flat fills/strokes. `Poster.astro` outputs `posterSvg(...)` via `set:html` inside a wrapper carrying `class`.

- [ ] **Step 1: Failing test** using `experimental_AstroContainer`: rendering `Poster` with `{ variant: "court", color: "court", caption: "T E N N I S", label: "Tennis court poster" }` yields HTML containing `role="img"`, `aria-label="Tennis court poster"`, `fill="#3F7D3A"` (case-insensitive) and `T E N N I S`; and no `linearGradient`, `radialGradient` or `filter`. Repeat the gradient assertion for all four variants in a loop.
- [ ] **Step 2:** `pnpm vitest run tests/poster.test.ts` → FAIL. (Vitest needs `getViteConfig` from `astro/config` in `vitest.config.ts`.) Implement.
- [ ] **Step 3:** → PASS. Commit `feat: add flat SVG poster component`.

### Task 4: Landing page

**Files:**
- Modify: `src/pages/index.astro`
- Create: `src/components/Hero.astro`, `src/components/ProjectCard.astro`, `tests/landing.test.ts`

**Interfaces:**
- Consumes: `SITE`, `SOCIAL_LINKS`, `Poster`, `sortProjects`, collection `projects`.
- Produces: `ProjectCard.astro` props `{ slug: string; index: number; total: number; title: string; summary: string; stack: string[]; poster; color; caption }` — whole card is one `<a href="/work/{slug}/">` containing the poster, `0{index} / 0{total}` label, title, summary, first three stack items.

- [ ] **Step 1: Failing test** (container API): `Hero` HTML contains `<h1` with `Kevin Janada`, the exact tagline, and five `<a` whose hrefs equal `SOCIAL_LINKS` hrefs in order; external links have `rel="noopener"`; email link text includes `EMAIL`. `ProjectCard` with slug `merp` renders `href="/work/merp/"` and `03 / 03` for index 3 total 3.
- [ ] **Step 2:** → FAIL. Implement per mockup A desktop/mobile boards: hero grid (name + tagline + buttons left, `hero` poster right; on mobile name first, buttons 2-column grid with Email spanning both, poster full width below); `<section id="work">` with label `SELECTED WORK`, cards in 3 columns desktop / 1 column mobile; 1.5px rules between sections. Buttons ≥ 44px tall.
- [ ] **Step 3:** `pnpm vitest run && pnpm build` → PASS.
- [ ] **Step 4: Visual check** with `pnpm preview` and Chrome devtools MCP at 1280px and 390px: screenshot both; at 390px `document.documentElement.scrollWidth <= 390` → true; Tab through the page and confirm a visible focus ring on every link.
- [ ] **Step 5:** Commit `feat: landing page with hero and project cards`.

### Task 5: Project page mockup (approval gate)

**Files:** design canvas artifact `189ff215-e20e-4140-9f5f-acaf44d8e488` (local copy `/private/tmp/claude-501/s/319372933123/scratchpad/portfolio-canvas/project/`; re-download with `read_file` if gone).

- [ ] **Step 1:** Add `Project.dc.html` (1280 wide) and `ProjectMobile.dc.html` (390 wide) to the canvas, Court posters style, showing Tennis Line Caller with the spec's ASCII layout: back link, `02 / 03 — TENNIS`, title, summary, `VIEW ON GITHUB ↗`, poster as hero (wide crop), body | stack column (stack above body on mobile), next-project strip. Add both to `canvas.json` under a "Project page" note.
- [ ] **Step 2:** Publish (`publish_files`, patch) and send Kevin the board links. **Stop Task 6 until Kevin approves**; Tasks 7–9 may proceed meanwhile.

### Task 6: Project detail page

**Files:**
- Create: `src/pages/work/[slug].astro`, `src/components/ProjectHero.astro`, `tests/project-hero.test.ts`

**Interfaces:**
- Consumes: `sortProjects`, `nextProject`, `Poster`, collection `projects`.
- Produces: `ProjectHero.astro` props `{ title: string; hero?: ImageMetadata; poster; color; caption }` — renders `<Image src={hero} alt="{title} screenshot" widths={[640, 1280, 1920]} />` when `hero` is set, else a wide `Poster` (`label="{title} poster"`).

- [ ] **Step 1: Failing test:** `ProjectHero` without `hero` contains `role="img"`; with a test image import (`tests/fixtures/hero.png`, any small PNG) contains `<img` and `alt="Tennis Line Caller screenshot"` and no `role="img"`.
- [ ] **Step 2:** → FAIL. Implement `ProjectHero`, then the page per the approved mockup: `getStaticPaths` over sorted projects; `0{n} / 0{total} — {caption without spaces}` label; `VIEW ON GITHUB ↗` (outlined Button as `<a>`, `rel="noopener"`), `LIVE ↗` only if `live`; body via `render(entry)`; stack list + `ROLE` / `YEAR` aside (above body on mobile); next-project link using `nextProject`. `Base` gets `ogImage="/og/{slug}.png"`.
- [ ] **Step 3:** `pnpm vitest run && pnpm build` → PASS; `dist/work/{ledgerlens,tennis-line-caller,merp}/index.html` exist.
- [ ] **Step 4: Visual check** as Task 4 Step 4 on `/work/tennis-line-caller/`, compare with the mockup.
- [ ] **Step 5:** Commit `feat: project detail pages`.

### Task 7: Blog collection, pages, RSS, figure plugin

**Files:**
- Modify: `src/content.config.ts`, `astro.config.mjs`
- Create: `src/lib/posts.ts`, `src/lib/rehype-figure.ts`, `src/pages/blog/index.astro`, `src/pages/blog/[slug].astro`, `src/pages/rss.xml.ts`, `src/content/blog/draft-test.md` (deleted at end of task), `tests/posts.test.ts`, `tests/rehype-figure.test.ts`

**Interfaces:**
- Produces: collection `blog` (glob `src/content/blog/*.md`; drafts are filtered by the `draft` flag, not by filename), schema `{ title: string; date: coerce.date(); summary: string; draft: boolean default false; tags?: string[] }`.
- Produces: `publishedPosts<T extends { data: { draft: boolean; date: Date } }>(posts: T[]): T[]` — drafts removed in production (`import.meta.env.PROD`), newest first; accepts an `includeDrafts = !import.meta.env.PROD` second param for testing.
- Produces: `rehypeFigure(): (tree: Root) => void` — a `<p>` whose only child is an `<img>` becomes `<figure><img/><figcaption>{title ?? alt}</figcaption></figure>`; no caption if both are empty.

- [ ] **Step 1: Failing tests:** `publishedPosts(posts, false)` drops `draft: true` and orders `2026-06-22` before `2026-06-10`. `rehypeFigure` via `unified().use(remarkParse).use(remarkRehype).use(rehypeFigure).use(rehypeStringify)` on `![Bird Breaker Menu](/a.png "Bird Breaker Menu")` outputs `<figure><img src="/a.png" alt="Bird Breaker Menu" title="Bird Breaker Menu"><figcaption>Bird Breaker Menu</figcaption></figure>`; an image inside a sentence is left alone.
- [ ] **Step 2:** → FAIL. Implement (add `unified remark-parse remark-rehype rehype-stringify unist-util-visit` as dev/deps as needed), register `rehypeFigure` in `markdown.rehypePlugins`.
- [ ] **Step 3:** Pages: `/blog/` label `WRITING`, rows of date (`YYYY.MM.DD`), title, summary; post page reading column `max-w-[680px]`, Inter 17–18px, figure captions in `.label`, code blocks on a darker paper tone. `rss.xml.ts` uses `publishedPosts(..., false)`. Sitemap `filter` excludes any draft slug.
- [ ] **Step 4:** With `draft-test.md` (`draft: true`), `pnpm build` → no `dist/blog/draft-test/`, not in `dist/rss.xml` or `dist/sitemap-0.xml`. Delete the fixture.
- [ ] **Step 5:** `pnpm vitest run && pnpm build` → PASS. Commit `feat: blog collection, pages, RSS and figure captions`.

### Task 8: Migrate posts, redirects, dist checker

**Files:**
- Create: `src/content/blog/basic-fmod-unity-integration.md`, `src/content/blog/cpp-wav-digital-sound-representation.md`, `src/content/blog/images/*` (from `.migrate/images`), `public/audio/bird-breaker/*` (from `.migrate/audio/bird-breaker`), `scripts/check-dist.mjs`, `tests/check-dist.test.ts`
- Modify: `astro.config.mjs` (redirects), `package.json` (`"check:dist": "node scripts/check-dist.mjs dist"`)
- Delete: `content/` (Hugo)

**Interfaces:**
- Produces: `scripts/check-dist.mjs` exports `checkDist(dir: string): Promise<string[]>` (list of problems) and runs it as CLI exiting 1 when non-empty. For each `dist/**/*.html`, every `href`/`src`/`srcset` starting with `/` (strip query/hash) must resolve to a file, a directory with `index.html`, or a redirect page. External links are skipped.

- [ ] **Step 1: Failing test** `tests/check-dist.test.ts`: on a temp dir with `index.html` linking `/ok/` (exists) and `/audio/missing.wav` (absent), `checkDist` returns exactly one problem mentioning `/audio/missing.wav`.
- [ ] **Step 2:** → FAIL. Implement (Node `fs` + a regex or `node-html-parser`).
- [ ] **Step 3:** Convert each post: TOML `+++` → YAML (`title`, `date`, `summary` written by you in one sentence, `draft: false`); `{{< figure src="/images/X.png" caption="C" >}}` → `![C](./images/X.png "C")`; `{{< audio src="/audio/…" >}}` → `<audio controls preload="none" src="/audio/…"></audio>`. Copy only the images the posts reference. `grep -c '{{<' src/content/blog/*.md` → 0.
- [ ] **Step 4:** Add redirects in `astro.config.mjs`: `"/posts/basic-fmod-unity-integration/"`, `"/posts/cpp-wav-digital-sound-representation/"` → `/blog/<slug>/`, `"/posts/"` → `"/blog/"`, `"/index.xml"` → `"/rss.xml"`. Extend `check-dist` CLI (not the pure function) with asserts: those four sources exist in `dist/` and contain their target URL.
- [ ] **Step 5:** `pnpm build && pnpm check:dist` → `0 problems`. Open both posts in preview, confirm every figure shows and all audio players load (`audio.readyState` after clicking play, or network 200). `git rm -r content/`.
- [ ] **Step 6:** Commit `feat: migrate Hugo posts with media and old-URL redirects`.

### Task 9: SEO, OG images, 404

**Files:**
- Create: `src/pages/og/[slug].png.ts`, `src/pages/404.astro`, `public/favicon.svg`, `public/robots.txt`

**Interfaces:**
- Consumes: `posterSvg` (Task 3). Produces: `/og/{slug}.png` 1200×630 PNG per project: paper ground, poster on the left, title as SVG `<text>` on the right, rendered with `sharp(Buffer.from(svg)).png()` in a static endpoint with `getStaticPaths`.

- [ ] **Step 1:** Endpoint + `404.astro` (label `404`, court-out joke line `OUT.`, link home). `robots.txt` with `Sitemap: https://kevinjanada.com/sitemap-index.xml`. Favicon: `KJ` ink square.
- [ ] **Step 2:** `pnpm build && pnpm check:dist` → 0 problems; `file dist/og/merp.png` → `PNG image data, 1200 x 630`; `dist/work/merp/index.html` has absolute `og:image` `https://kevinjanada.com/og/merp.png` and a canonical link.
- [ ] **Step 3:** Commit `feat: OG images, 404, robots and favicon`.

### Task 10: Lighthouse, Dokploy deploy, handoff

Deploy target changed by Kevin (2026-12-11): Dokploy on Hetzner (`https://your-dokploy-dashboard.example`), not the T430. Build locally; upload with Dokploy's **Drop** provider, the same way `~/projects/cerdaslabs.id/scripts/deploy.sh` ships cerdaslabs.id.

**Files:**
- Create: `scripts/deploy.sh` (adapted from `~/projects/cerdaslabs.id/scripts/deploy.sh`), `deploy/Dockerfile`, `deploy/nginx.conf`, `README.md`
- Delete: old `deploy.sh` (T430 version)
- Modify: `.gitignore` (`.env.deploy`)

**Interfaces:**
- `scripts/deploy.sh [--dry-run] [--yes] [--no-wait] [--keep] [--zip FILE]`, env `DOKPLOY_API_KEY` (from `.env.deploy`, mode 600), `DOKPLOY_URL` (default `https://your-dokploy-dashboard.example`), `DOKPLOY_APP_ID` (the app created in Step 3), `PUBLIC_URL` (`https://kevinjanada.com`).
- Zip layout: `Dockerfile`, `nginx.conf`, `site/` (= `dist/`). Dokploy build type `dockerfile`: `FROM nginx:alpine`, copy `site/` to `/usr/share/nginx/html`, copy `nginx.conf`. Own nginx config (instead of Dokploy's `static` type) so Astro's `/404.html` is served with status 404 (`error_page 404 /404.html`), `/_astro/*` gets `Cache-Control: public, max-age=31536000, immutable`, HTML gets `no-cache`, gzip on.

- [ ] **Step 1:** Lighthouse via Chrome devtools MCP (`lighthouse_audit`) against `pnpm preview` for `/` and `/work/tennis-line-caller/`, mobile. Expected: performance ≥ 95, accessibility ≥ 95. Fix and recommit until met.
- [ ] **Step 2:** Write `deploy/`, adapt the script: `pnpm install --frozen-lockfile`, `pnpm astro check`, `pnpm vitest run`, `pnpm build`, `pnpm check:dist`, assemble the zip, assert `Dockerfile` + `site/index.html` in it, live marker = a build stamp `<meta name="build" content="<git sha>-<timestamp>">` written by `Base.astro` from `import.meta.env.PUBLIC_BUILD_ID` (script sets it). Local check: `docker build` the assembled folder, run on :8080, `/` → 200, `/nope/` → 404 with the 404 page, `/posts/` → redirect page. `./scripts/deploy.sh --dry-run` → prints the request, no upload.
- [ ] **Step 3 (needs Kevin's go):** Via Dokploy MCP: `project-create` "kevinjanada.com", `application-create` (sourceType `drop`), `application-saveBuildType` (`dockerfile`, dockerfile `Dockerfile`, context `.`), `domain-create` for `kevinjanada.com` and `www.kevinjanada.com` (https, letsencrypt, port 80). DNS for kevinjanada.com is on Cloudflare: add A records for both hosts pointing at the Hetzner server's IP (DNS only, grey cloud, so Let's Encrypt can issue). Kevin puts the API key in `.env.deploy` (or reuses `~/projects/cerdaslabs.id/.env.deploy` via `DEPLOY_ENV_FILE`).
- [ ] **Step 4 (needs Kevin's go):** `./scripts/deploy.sh --yes` → deployment `done`, live check finds the build stamp at `https://kevinjanada.com`. Verify `/work/merp/`, `/blog/basic-fmod-unity-integration/`, `/posts/` redirect, `/rss.xml`, a 404, and HTTPS on `www`.
- [ ] **Step 5:** Commit `chore: Dokploy deploy script and README` (README: commands, adding a project, swapping a hero, writing a post, deploying). Report to Kevin: merging `astro` into `main` and pushing are his call; list the draft project texts to edit.
