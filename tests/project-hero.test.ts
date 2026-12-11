import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test } from "vitest";
import ProjectHero from "../src/components/ProjectHero.astro";
import hero from "./fixtures/hero.png";

const base = { title: "Tennis Line Caller", poster: "court", color: "court", caption: "T E N N I S" } as const;

test("without a hero image the poster is shown", async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(ProjectHero, { props: base });
  expect(html).toContain('role="img"');
  expect(html).toContain('aria-label="Tennis Line Caller poster"');
  expect(html).not.toContain("<img");
});

test("with a hero image the screenshot replaces the poster", async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(ProjectHero, { props: { ...base, hero } });
  expect(html).toContain("<img");
  expect(html).toContain('alt="Tennis Line Caller screenshot"');
  expect(html).not.toContain('role="img"');
});
