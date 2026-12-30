// Only category codes cross the network. All card detail pages share one code.
export const publicPages = {
  home: "/",
  generator: "/tarot-card-generator",
  love: "/love-tarot",
  career: "/career-tarot",
  money: "/money-tarot",
  daily: "/daily-tarot",
  next: "/next-step-tarot",
  three: "/three-card-tarot",
  six: "/six-card-tarot",
  spreads: "/tarot-spreads",
  pairs: "/tarot-card-combinations",
  meanings: "/tarot-card-meanings",
  detail: "/tarot-card-meanings/*",
  about: "/about",
  contact: "/contact",
};
export function pageCode(path) {
  const p = path.replace(/\/$/, "") || "/";
  if (/^\/tarot-card-meanings\/[a-z-]+$/.test(p)) return "detail";
  return Object.keys(publicPages).find((k) => publicPages[k] === p);
}
export const origins = [
  "direct",
  "google",
  "bing",
  "duckduckgo",
  "yahoo",
  "pinterest",
  "facebook",
  "instagram",
  "reddit",
  "other",
];
