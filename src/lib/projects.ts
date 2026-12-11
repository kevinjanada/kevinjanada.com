type Ordered = { data: { order: number } };

export function sortProjects<T extends Ordered>(items: T[]): T[] {
  return [...items].sort((a, b) => a.data.order - b.data.order);
}

export function nextProject<T>(sorted: T[], index: number): T {
  return sorted[(index + 1) % sorted.length];
}
