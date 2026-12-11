import { expect, test } from "vitest";
import { SITE, SOCIAL_LINKS } from "../src/lib/site";

test("social links in order with exact hrefs", () => {
  expect(SOCIAL_LINKS.map((l) => l.label)).toEqual(["GitHub", "Instagram", "Threads", "TikTok", "Email"]);
  expect(SOCIAL_LINKS.at(-1)!.href).toBe("mailto:kevin.janada@gmail.com");
  expect(SOCIAL_LINKS[2].href).toBe("https://www.threads.com/@janada.kev");
  expect(SOCIAL_LINKS[3].href).toBe("https://www.tiktok.com/@janada.kev");
  expect(SOCIAL_LINKS[0].href).toBe("https://github.com/kevinjanada");
  expect(SOCIAL_LINKS[1].href).toBe("https://instagram.com/janada.kev");
});

test("tagline copy is exact", () => {
  expect(SITE.tagline).toBe("💻 Software, 🎾 Tennis, ☕ Coffee");
});
