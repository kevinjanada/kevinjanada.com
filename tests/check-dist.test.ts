import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { checkDist } from "../scripts/check-dist.mjs";

function site(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), "dist-"));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

test("reports a missing local media file and nothing else", async () => {
  const dir = site({
    "index.html": '<a href="/ok/">ok</a><audio src="/audio/missing.wav"></audio><a href="https://x.com/">ext</a><a href="mailto:a@b.c">m</a>',
    "ok/index.html": "<p>ok</p>",
  });
  const problems = await checkDist(dir);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain("/audio/missing.wav");
});

test("follows srcset, strips query and hash, and accepts files", async () => {
  const dir = site({
    "index.html": '<img srcset="/a.png 1x, /b.png 2x"><a href="/ok/#top">x</a><link href="/rss.xml?x=1">',
    "a.png": "",
    "b.png": "",
    "ok/index.html": "",
    "rss.xml": "",
  });
  expect(await checkDist(dir)).toEqual([]);
});

test("a link to a directory without index.html is a problem", async () => {
  const dir = site({ "index.html": '<a href="/nope/">x</a>' });
  expect(await checkDist(dir)).toEqual([expect.stringContaining("/nope/")]);
});
