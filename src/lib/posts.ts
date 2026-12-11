type Dated = { data: { draft: boolean; date: Date } };

export function publishedPosts<T extends Dated>(posts: T[], includeDrafts = !import.meta.env.PROD): T[] {
  return posts
    .filter((p) => includeDrafts || !p.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const formatDate = (d: Date) => d.toISOString().slice(0, 10).replaceAll("-", ".");
