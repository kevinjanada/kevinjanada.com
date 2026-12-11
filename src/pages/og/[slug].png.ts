import type { APIContext, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import { ogPng, type OgInput } from "@/lib/og";
import { SITE } from "@/lib/site";

export const getStaticPaths = (async () => {
  const projects = await getCollection("projects");
  const pages: { params: { slug: string }; props: { og: OgInput } }[] = projects.map((p) => ({
    params: { slug: p.id },
    props: { og: { title: p.data.title, summary: p.data.summary, poster: p.data.poster, color: p.data.color, caption: p.data.caption } },
  }));
  pages.push({
    params: { slug: "default" },
    props: {
      og: {
        title: SITE.title,
        summary: "Full-stack developer. Software, tennis, coffee. Open to remote work.",
        poster: "hero",
        color: "clay",
        caption: "S O F T W A R E",
        eyebrow: "PORTFOLIO",
      },
    },
  });
  return pages;
}) satisfies GetStaticPaths;

export async function GET({ props }: APIContext<{ og: OgInput }>) {
  return new Response(new Uint8Array(await ogPng(props.og)), { headers: { "Content-Type": "image/png" } });
}
