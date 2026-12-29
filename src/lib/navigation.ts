// Keep the shared destinations independent of navigation order.
export const destinations = {
  home: ['/', 'Draw One Card'],
  generator: ['/tarot-card-generator', 'Tarot Card Generator'],
  free: ['/free-tarot-reading', 'Free Reading'],
  spreads: ['/tarot-spreads', 'Tarot Spreads'],
  three: ['/three-card-tarot', 'Three Cards'],
  six: ['/six-card-tarot', 'Six Cards'],
  combinations: ['/tarot-card-combinations', 'Tarot Card Combinations'],
  library: ['/tarot-card-meanings', 'Card Meanings'],
  yes: ['/yes-or-no-tarot', 'Yes or No'],
  daily: ['/daily-tarot', 'Daily Tarot'],
  love: ['/love-tarot', 'Love Tarot'],
  career: ['/career-tarot', 'Career Tarot'],
  money: ['/money-tarot', 'Money Tarot'],
  birth: ['/birth-tarot-card', 'Birth Card Calculator'],
  about: ['/about', 'About'],
  sources: ['/about#sources-and-credits', 'Sources and Credits'],
  contact: ['/contact', 'Contact'],
  privacy: ['/privacy-policy', 'Privacy Policy'],
  terms: ['/terms', 'Terms of Use'],
  disclaimer: ['/disclaimer', 'Tarot Disclaimer'],
  cookies: ['/cookie-policy', 'Cookie Policy'],
} as const;

type Item = keyof typeof destinations;
const readings = ['home', 'generator', 'free', 'yes', 'daily'] as const;
const spreads = ['spreads', 'three', 'six'] as const;
const tools = ['love', 'career', 'money', 'birth'] as const;
type Group = [string, readonly Item[]];

export const mobileGroups: Group[] = [
  ['Readings', readings],
  ['Tarot Spreads', spreads],
  ['Explore Tarot', tools],
  ['Learn', ['library', 'combinations']],
];

export const footerGroups: Group[] = [
  ['Tarot Readings', readings],
  ['Explore Tarot', [...spreads, ...tools]],
  ['Learn & About', ['library', 'combinations', 'about', 'sources', 'contact']],
  ['Legal', ['privacy', 'terms', 'disclaimer', 'cookies']],
];

export const layoutLinks = [
  ['home', 1, 'A quick focus'],
  ['three', 3, 'Past, present and future'],
  ['six', 6, 'Explore a decision'],
] as const;

export const toolLinks = [
  ['combinations', 'Read two cards together', 'M2 5h8v14H2z M14 5h8v14h-8z M5 12h2 M17 12h2'],
  ['love', 'Explore a relationship', 'M12 21 3.6 12.6C-1 7.8 5.8 0 12 6.3 18.2 0 25 7.8 20.4 12.6Z'],
  ['career', 'Reflect on your work', 'M3 7h18v13H3z M8 7V4h8v3 M3 11q9 5 18 0 M12 12v3'],
  ['money', 'Explore your spending habits', 'M3 6a7 3 0 1 0 14 0 7 3 0 1 0 -14 0 M3 6v9q0 3 7 3 M3 11q0 3 7 3 M17 6v4 M21 16a5 5 0 1 1 -10 0 5 5 0 1 1 10 0'],
  ['birth', 'Discover your birth cards', 'M10 4Q11 12 18 13Q11 14 10 22Q9 14 2 13Q9 12 10 4Z M19 2v6 M16 5h6'],
] as const;
