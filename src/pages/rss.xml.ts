import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";
import { publishedPosts } from "@/lib/posts";
import { SITE } from "@/lib/site";

export async function GET(context: APIContext) {
  const posts = publishedPosts(await getCollection("blog"), false);
  return rss({
    title: `${SITE.title} — Blog`,
    description: "Writing by Kevin Janada on software, audio programming and the things I build.",
    site: context.site ?? SITE.url,
    items: posts.map((p) => ({
      title: p.data.title,
      pubDate: p.data.date,
      description: p.data.summary,
      link: `/blog/${p.id}/`,
    })),
  });
}
