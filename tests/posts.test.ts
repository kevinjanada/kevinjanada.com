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

test("formatDate uses Jakarta time, not UTC", async () => {
  const { formatDate } = await import("../src/lib/posts");
  expect(formatDate(new Date("2026-06-22T06:48:43+07:00"))).toBe("2026.06.22");
  expect(formatDate(new Date("2026-06-10T14:22:03+07:00"))).toBe("2026.06.10");
});
