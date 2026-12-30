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

export const footerGroups: Group[] = [
  ['Tarot Readings', readings],
  ['Explore Tarot', [...spreads, ...tools]],
  ['Learn & About', ['library', 'combinations', 'about', 'sources', 'contact']],
  ['Legal', ['privacy', 'terms', 'disclaimer', 'cookies']],
];

export const mainLinks = ['free', 'love', 'career', 'yes', 'daily'] as const;

// The same destinations and labels are used by both menu layouts.
export const toolGroups = [
  ['Tarot Readings', [
    ['generator', 'Tarot Card Generator', 'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3'],
    ['home', 'One Card Tarot', 'M6 3h12v18H6z M12 8l2 4-2 4-2-4z'],
    ['three', 'Three Card Tarot', 'M8 4h8v16H8z M5 6l-4 1 3 12 1-.3 M19 6l4 1-3 12-1-.3'],
    ['six', 'Six Card Tarot', 'M2 3h5v8H2z M10 3h5v8h-5z M18 3h5v8h-5z M2 14h5v8H2z M10 14h5v8h-5z M18 14h5v8h-5z'],
  ]],
  ['More Tools', [
    ['money', 'Money Tarot', 'M3 6a7 3 0 1 0 14 0 7 3 0 1 0 -14 0 M3 6v9q0 3 7 3 M3 11q0 3 7 3 M17 6v4 M21 16a5 5 0 1 1 -10 0 5 5 0 1 1 10 0'],
    ['birth', 'Birth Card Calculator', 'M10 4Q11 12 18 13Q11 14 10 22Q9 14 2 13Q9 12 10 4Z M19 2v6 M16 5h6'],
    ['spreads', 'Tarot Spreads', 'M9 2h6v9H9z M2 13h6v9H2z M16 13h6v9h-6z'],
    ['combinations', 'Tarot Card Combinations', 'M2 5h8v14H2z M14 5h8v14h-8z M5 12h2 M17 12h2'],
  ]],
] as const;

export const meaningLinks = [
  ['', 'All 78 Tarot Cards'],
  ['major-arcana', 'Major Arcana'],
  ['minor-arcana', 'Minor Arcana'],
  ['cups', 'Suit of Cups'],
  ['wands', 'Suit of Wands'],
  ['swords', 'Suit of Swords'],
  ['pentacles', 'Suit of Pentacles'],
] as const;
