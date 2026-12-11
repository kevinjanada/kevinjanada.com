import { expect, test } from "vitest";
import { nextProject, sortProjects } from "../src/lib/projects";

const p = (order: number) => ({ id: `p${order}`, data: { order } });

test("sortProjects orders ascending by order", () => {
  expect(sortProjects([p(3), p(1), p(2)]).map((x) => x.data.order)).toEqual([1, 2, 3]);
});

test("sortProjects does not mutate its input", () => {
  const input = [p(2), p(1)];
  sortProjects(input);
  expect(input.map((x) => x.data.order)).toEqual([2, 1]);
});

test("nextProject wraps from last to first", () => {
  const list = [p(1), p(2), p(3)];
  expect(nextProject(list, 2)).toBe(list[0]);
  expect(nextProject(list, 0)).toBe(list[1]);
});
