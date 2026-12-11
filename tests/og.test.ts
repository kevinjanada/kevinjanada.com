import sharp from "sharp";
import { expect, test } from "vitest";
import { ogPng, ogSvg } from "../src/lib/og";

const project = { title: "Tennis & Line <Caller>", summary: "Calls.", poster: "court", color: "court", caption: "T E N N I S" } as const;

test("ogSvg is 1200×630, includes the escaped title and the poster", () => {
  const svg = ogSvg(project);
  expect(svg).toContain('width="1200" height="630"');
  expect(svg).toContain("Tennis &amp; Line");
  expect(svg).toContain("&lt;Caller&gt;");
  expect(svg).not.toContain("<Caller>");
  expect(svg.toLowerCase()).toContain("#3f7d3a");
});

test("ogPng renders a 1200×630 PNG", async () => {
  const meta = await sharp(await ogPng(project)).metadata();
  expect([meta.format, meta.width, meta.height]).toEqual(["png", 1200, 630]);
});
