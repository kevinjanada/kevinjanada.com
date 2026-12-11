import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { expect, test } from "vitest";
import Poster from "../src/components/Poster.astro";
import { posterSvg, type PosterVariant } from "../src/lib/poster-svg";

test("Poster renders an accessible court poster in court green", async () => {
  const container = await AstroContainer.create();
  const html = await container.renderToString(Poster, {
    props: { variant: "court", color: "court", caption: "T E N N I S", label: "Tennis court poster" },
  });
  expect(html).toContain('role="img"');
  expect(html).toContain('aria-label="Tennis court poster"');
  expect(html.toLowerCase()).toContain('fill="#3f7d3a"');
  expect(html).toContain("T E N N I S");
  expect(html).toContain("<title>Tennis court poster</title>");
});

test("every variant is flat: no gradients or filters", () => {
  const variants: PosterVariant[] = ["ledger", "court", "blocks", "hero"];
  for (const variant of variants) {
    const svg = posterSvg({ variant, color: "clay", caption: "X", label: "x" });
    expect(svg).toMatch(/^<svg/);
    expect(svg).not.toMatch(/linearGradient|radialGradient|filter|box-shadow/);
  }
});

test("two posters of the same variant on one page get unique clip ids", () => {
  const a = posterSvg({ variant: "ledger", color: "blue", caption: "A", label: "a" });
  const b = posterSvg({ variant: "ledger", color: "blue", caption: "B", label: "b" });
  const id = (s: string) => s.match(/clipPath id="([^"]+)"/)![1];
  expect(id(a)).not.toBe(id(b));
});

test("caption text is escaped", () => {
  const svg = posterSvg({ variant: "court", color: "court", caption: "<b>&", label: 'a "b"' });
  expect(svg).toContain("&lt;b&gt;&amp;");
  expect(svg).toContain('aria-label="a &quot;b&quot;"');
});
