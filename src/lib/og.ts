import sharp from "sharp";
import { COLORS, posterShapes, posterViewBox, type PosterColor, type PosterVariant } from "./poster-svg";

export type OgInput = {
  title: string;
  summary: string;
  poster: PosterVariant;
  color: PosterColor;
  caption: string;
  eyebrow?: string;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Greedy word wrap to at most `max` characters per line, `limit` lines. */
function wrap(text: string, max: number, limit: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && (line + " " + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  if (lines.length > limit) {
    lines.length = limit;
    lines[limit - 1] = lines[limit - 1].replace(/\s*\S*$/, "") + "…";
  }
  return lines;
}

export function ogSvg({ title, summary, poster, color, caption, eyebrow = "KEVIN JANADA — WORK" }: OgInput): string {
  const { paper, ink } = COLORS;
  const posterW = poster === "hero" ? 432 : 405;
  const titleLines = wrap(title, 16, 3);
  const titleSize = titleLines.length > 2 ? 64 : 76;
  const titleTspans = titleLines
    .map((l, i) => `<tspan x="540" dy="${i === 0 ? 0 : titleSize * 1.02}">${esc(l)}</tspan>`)
    .join("");
  const summaryY = 190 + titleLines.length * titleSize * 1.02 + 20;
  const summaryTspans = wrap(summary, 38, 3)
    .map((l, i) => `<tspan x="540" dy="${i === 0 ? 0 : 38}">${esc(l)}</tspan>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${paper}"/>
<svg x="60" y="45" width="${posterW}" height="540" viewBox="${posterViewBox(poster)}">${posterShapes({ variant: poster, color, caption })}</svg>
<text x="540" y="110" fill="${ink}" font-family="Space Grotesk, Helvetica, Arial, sans-serif" font-size="20" font-weight="500" letter-spacing="5">${esc(eyebrow)}</text>
<line x1="540" y1="135" x2="1140" y2="135" stroke="${ink}" stroke-width="2"/>
<text x="540" y="${190 + titleSize * 0.6}" fill="${ink}" font-family="Space Grotesk, Helvetica, Arial, sans-serif" font-size="${titleSize}" font-weight="600" letter-spacing="-2">${titleTspans}</text>
<text x="540" y="${summaryY + titleSize * 0.4}" fill="${COLORS.ink}" opacity="0.75" font-family="Inter, Helvetica, Arial, sans-serif" font-size="28">${summaryTspans}</text>
<text x="1140" y="585" text-anchor="end" fill="${ink}" font-family="Space Grotesk, Helvetica, Arial, sans-serif" font-size="20" letter-spacing="5">KEVINJANADA.COM</text>
</svg>`;
}

export const ogPng = (input: OgInput) => sharp(Buffer.from(ogSvg(input))).png().toBuffer();
