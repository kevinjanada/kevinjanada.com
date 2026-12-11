import { expect, test } from "vitest";
import { publishedPosts } from "../src/lib/posts";

const post = (id: string, date: string, draft = false) => ({ id, data: { date: new Date(date), draft } });

test("publishedPosts drops drafts and sorts newest first", () => {
  const out = publishedPosts([post("a", "2026-06-10"), post("d", "2026-07-01", true), post("b", "2026-06-22")], false);
  expect(out.map((p) => p.id)).toEqual(["b", "a"]);
});

test("publishedPosts keeps drafts when asked (dev preview)", () => {
  const out = publishedPosts([post("a", "2026-06-10"), post("d", "2026-07-01", true)], true);
  expect(out.map((p) => p.id)).toEqual(["d", "a"]);
});
