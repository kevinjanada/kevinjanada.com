import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { beforeAll, expect, test } from "vitest";
import Hero from "../src/components/Hero.astro";
import ProjectCard from "../src/components/ProjectCard.astro";
import { SOCIAL_LINKS } from "../src/lib/site";

let container: AstroContainer;
beforeAll(async () => {
  container = await AstroContainer.create();
});

test("Hero has the name, exact tagline and five links in order", async () => {
  const html = await container.renderToString(Hero);
  expect(html).toMatch(/<h1[^>]*>[\s\S]*Kevin[\s\S]*Janada[\s\S]*<\/h1>/);
  expect(html).toContain("💻 Software, 🎾 Tennis, ☕ Coffee");
  const hrefs = [...html.matchAll(/<a[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  expect(hrefs).toEqual(SOCIAL_LINKS.map((l) => l.href));
});

test("Hero external links open safely and the email link says EMAIL", async () => {
  const html = await container.renderToString(Hero);
  const anchors = [...html.matchAll(/<a[^>]*>[\s\S]*?<\/a>/g)].map((m) => m[0]);
  for (const a of anchors.filter((a) => a.includes("https://"))) expect(a).toContain('rel="noopener"');
  const email = anchors.find((a) => a.includes("mailto:"))!;
  expect(email).toMatch(/Email/i);
});

test("ProjectCard links to the project page and numbers it", async () => {
  const html = await container.renderToString(ProjectCard, {
    props: {
      slug: "merp",
      index: 3,
      total: 3,
      title: "merp",
      summary: "A mini ERP.",
      stack: ["FastAPI", "PostgreSQL", "SQLAlchemy", "Celery + Redis"],
      poster: "blocks",
      color: "mustard",
      caption: "E R P",
    },
  });
  expect(html).toContain('href="/work/merp/"');
  expect(html).toContain("03 / 03");
  expect(html).toContain("SQLAlchemy");
  expect(html).not.toContain("Celery + Redis");
});
