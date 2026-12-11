#!/usr/bin/env node
// Checks a built site for internal links and media that point at nothing.
import { readdir, readFile, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ATTR = /\s(?:href|src|srcset|poster)="([^"]*)"/g;

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith(".html")) yield path;
  }
}

const exists = async (p) => stat(p).then((s) => s, () => null);

async function resolves(root, url) {
  const clean = decodeURIComponent(url.split(/[?#]/)[0]);
  const target = join(root, clean);
  const s = await exists(target);
  if (s?.isFile()) return true;
  if (s?.isDirectory()) return Boolean(await exists(join(target, "index.html")));
  return false;
}

function localUrls(value, attrIsSrcset) {
  const parts = attrIsSrcset ? value.split(",").map((c) => c.trim().split(/\s+/)[0]) : [value];
  return parts.filter((u) => u.startsWith("/") && !u.startsWith("//"));
}

/** @returns {Promise<string[]>} one line per broken reference */
export async function checkDist(root) {
  const problems = [];
  for await (const file of htmlFiles(root)) {
    const html = await readFile(file, "utf8");
    for (const m of html.matchAll(ATTR)) {
      const isSrcset = m[0].trimStart().startsWith("srcset");
      for (const url of localUrls(m[1], isSrcset)) {
        if (!(await resolves(root, url))) problems.push(`${relative(root, file)} → ${url}`);
      }
    }
  }
  return [...new Set(problems)];
}

// Old Hugo URLs that must keep working: source → expected target.
const REDIRECTS = {
  "posts/basic-fmod-unity-integration/index.html": "/blog/basic-fmod-unity-integration/",
  "posts/cpp-wav-digital-sound-representation/index.html": "/blog/cpp-wav-digital-sound-representation/",
  "posts/index.html": "/blog/",
};

// Old Hugo feed URL: served as the same RSS feed (a redirect page would be HTML).
const FEEDS = ["rss.xml", "index.xml"];

async function checkRedirects(root) {
  const problems = [];
  for (const [src, target] of Object.entries(REDIRECTS)) {
    const body = await readFile(join(root, src), "utf8").catch(() => null);
    if (body === null) problems.push(`missing redirect page ${src}`);
    else if (!body.includes(target)) problems.push(`${src} does not point to ${target}`);
  }
  for (const feed of FEEDS) {
    const body = await readFile(join(root, feed), "utf8").catch(() => "");
    if (!body.includes("<rss")) problems.push(`${feed} is not an RSS feed`);
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = process.argv[2] ?? "dist";
  const problems = [...(await checkDist(root)), ...(await checkRedirects(root))];
  for (const p of problems) console.error(`✗ ${p}`);
  console.log(`${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
