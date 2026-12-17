import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import NowPlaying from "../src/components/NowPlaying.astro";
import { SITE } from "../src/lib/site";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

test("site config has the ListenBrainz username", () => {
  expect(SITE.listenbrainz).toBe("kvnj93");
});

test("NowPlaying renders the widget: ListenBrainz, card on desktop, bar on mobile", async () => {
  const html = await container.renderToString(NowPlaying);
  const tag = html.match(/<now-playing[^>]*>/)?.[0] ?? "";
  expect(tag).toContain('username="kvnj93"');
  expect(tag).toContain('source="listenbrainz"');
  expect(tag).toContain('variant="card"');
  expect(tag).toContain('mobile-variant="bar"');
  expect(tag).not.toContain("api-key");
});

test("Base layout includes NowPlaying", () => {
  const base = readFileSync(new URL("../src/layouts/Base.astro", import.meta.url), "utf8");
  expect(base).toMatch(/import NowPlaying from "@\/components\/NowPlaying.astro"/);
  expect(base).toContain("<NowPlaying />");
});

test("global styles theme the widget with the site palette and reserve room for the mobile bar", () => {
  const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");
  const block = css.match(/now-playing\s*\{[^}]*\}/)?.[0] ?? "";
  expect(block).toContain("--np-bg: var(--color-paper)");
  expect(block).toContain("--np-accent: var(--color-clay)");
  expect(block).toContain("--np-radius: 0");
  expect(css).toMatch(/html\.has-now-playing body\s*\{\s*padding-bottom/);
});
