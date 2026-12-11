import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { expect, test } from "vitest";
import { rehypeFigure } from "../src/lib/rehype-figure";

const render = async (md: string) =>
  String(await unified().use(remarkParse).use(remarkRehype).use(rehypeFigure).use(rehypeStringify).process(md));

test("a standalone image with a title becomes a figure with a caption", async () => {
  expect(await render('![Bird Breaker Menu](/a.png "Bird Breaker Menu")')).toBe(
    '<figure><img src="/a.png" alt="Bird Breaker Menu" title="Bird Breaker Menu"><figcaption>Bird Breaker Menu</figcaption></figure>',
  );
});

test("caption falls back to alt text", async () => {
  expect(await render("![Only alt](/a.png)")).toContain("<figcaption>Only alt</figcaption>");
});

test("no figcaption when alt and title are empty", async () => {
  const html = await render("![](/a.png)");
  expect(html).toContain("<figure>");
  expect(html).not.toContain("figcaption");
});

test("an image inside a sentence is left alone", async () => {
  expect(await render("Look ![x](/a.png) here")).toBe('<p>Look <img src="/a.png" alt="x"> here</p>');
});
