export type PosterVariant = "ledger" | "court" | "blocks" | "hero";
export type PosterColor = "blue" | "court" | "mustard" | "clay";

export const COLORS = {
  paper: "#F2EEE5",
  ink: "#161616",
  blue: "#2340A8",
  court: "#3F7D3A",
  mustard: "#E3A21A",
  clay: "#D9542B",
  ball: "#E8DF4A",
} as const;

export type PosterOptions = {
  variant: PosterVariant;
  color: PosterColor;
  caption: string;
  label: string;
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

let uid = 0;

/** Shapes only (no outer <svg>), drawn on a 300×400 board, or 400×500 for `hero`. */
export function posterShapes({ variant, color, caption }: Omit<PosterOptions, "label">): string {
  const { paper, ink, ball, clay } = COLORS;
  const bg = COLORS[color];
  const captionFill = color === "mustard" ? ink : paper;
  const text = (x: number, y: number, size: number, spacing: number) =>
    `<text x="${x}" y="${y}" text-anchor="middle" fill="${captionFill}" font-family="Inter, sans-serif" font-size="${size}" letter-spacing="${spacing}">${esc(caption)}</text>`;

  switch (variant) {
    case "hero":
      return `<rect width="400" height="500" fill="${bg}"/>
<line x1="40" y1="500" x2="400" y2="140" stroke="${paper}" stroke-width="6"/>
<line x1="0" y1="330" x2="400" y2="330" stroke="${ink}" stroke-width="3"/>
<circle cx="230" cy="210" r="96" fill="${paper}"/>
<path d="M150 160 Q230 230 310 160" stroke="${bg}" stroke-width="5" fill="none"/>
<path d="M150 262 Q230 192 310 262" stroke="${bg}" stroke-width="5" fill="none"/>
${text(200, 470, 12, 9)}`;
    case "ledger": {
      const id = `lens-${++uid}`;
      const rows = [70, 110, 150, 190, 230, 270].map((y) => `<line x1="30" y1="${y}" x2="270" y2="${y}"/>`).join("");
      return `<rect width="300" height="400" fill="${bg}"/>
<defs><clipPath id="${id}"><circle cx="140" cy="170" r="78"/></clipPath></defs>
<g stroke="${paper}" stroke-opacity="0.4" stroke-width="2">${rows}</g>
<circle cx="140" cy="170" r="78" fill="${paper}"/>
<g clip-path="url(#${id})" stroke="${bg}" stroke-width="7"><line x1="0" y1="120" x2="300" y2="120"/><line x1="0" y1="170" x2="300" y2="170"/><line x1="0" y1="220" x2="300" y2="220"/></g>
<line x1="196" y1="226" x2="250" y2="280" stroke="${paper}" stroke-width="14" stroke-linecap="square"/>
${text(150, 372, 11, 10)}`;
    }
    case "court":
      return `<rect width="300" height="400" fill="${bg}"/>
<g stroke="${paper}" stroke-width="3" fill="none"><rect x="60" y="50" width="180" height="280"/><line x1="82" y1="50" x2="82" y2="330"/><line x1="218" y1="50" x2="218" y2="330"/><line x1="82" y1="120" x2="218" y2="120"/><line x1="82" y1="260" x2="218" y2="260"/><line x1="150" y1="120" x2="150" y2="260"/></g>
<line x1="44" y1="190" x2="256" y2="190" stroke="${ink}" stroke-width="4"/>
<circle cx="218" cy="300" r="9" fill="${ball}"/>
${text(150, 372, 11, 10)}`;
    case "blocks":
      return `<rect width="300" height="400" fill="${bg}"/>
<rect x="70" y="230" width="160" height="70" fill="${ink}"/>
<rect x="95" y="160" width="120" height="70" fill="${paper}"/>
<rect x="115" y="90" width="80" height="70" fill="${ink}"/>
<circle cx="225" cy="95" r="22" fill="${clay}"/>
${text(150, 372, 11, 10)}`;
  }
}

export const posterViewBox = (variant: PosterVariant) => (variant === "hero" ? "0 0 400 500" : "0 0 300 400");

export function posterSvg(opts: PosterOptions): string {
  const label = esc(opts.label);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${posterViewBox(opts.variant)}" width="100%" height="100%" role="img" aria-label="${label}" style="display:block"><title>${label}</title>${posterShapes(opts)}</svg>`;
}
