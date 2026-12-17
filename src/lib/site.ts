export const SITE = {
  title: "Kevin Janada",
  url: "https://kevinjanada.com",
  tagline: "💻 Software, 🎾 Tennis, ☕ Coffee",
  description:
    "Kevin Janada is a full-stack developer building web apps with React, Next.js and TypeScript. Open to remote work.",
  email: "kevin.janada@gmail.com",
  /** ListenBrainz account shown in the "now playing" widget. */
  listenbrainz: "kvnj93",
} as const;

export type SocialLink = {
  label: "GitHub" | "Instagram" | "Threads" | "TikTok" | "Email";
  href: string;
};

export const SOCIAL_LINKS: SocialLink[] = [
  { label: "GitHub", href: "https://github.com/kevinjanada" },
  { label: "Instagram", href: "https://instagram.com/janada.kev" },
  { label: "Threads", href: "https://www.threads.com/@janada.kev" },
  { label: "TikTok", href: "https://www.tiktok.com/@janada.kev" },
  { label: "Email", href: `mailto:${SITE.email}` },
];
