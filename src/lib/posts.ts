type Dated = { data: { draft: boolean; date: Date } };

export function publishedPosts<T extends Dated>(posts: T[], includeDrafts = !import.meta.env.PROD): T[] {
  return posts
    .filter((p) => includeDrafts || !p.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

const jakarta = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" });

/** YYYY.MM.DD in Kevin's time zone (posts carry +07:00 timestamps). */
export const formatDate = (d: Date) => jakarta.format(d).replaceAll("-", ".");
