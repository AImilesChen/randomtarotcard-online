import { readFileSync } from 'node:fs';
import { marked } from 'marked';
import routes from '../../content/routes.json';
import cardList from '../../content/cards.json';
import readings from '../../content/deck.json';
import birthTexts from '../../content/birth-cards.json';
import { checkBirthCards } from './birth';

export const origin = 'https://randomtarotcard.online';
export const pages = routes;
export const suits = ['Major Arcana', 'Wands', 'Cups', 'Swords', 'Pentacles'];
export const cards = cardList;
checkBirthCards(birthTexts, cards);
export const birthCards = birthTexts.map(row => ({
  ...row, ...cards.find(card => card.id === row.id)!,
}));
export const ids = cards.map((c) => c.id);
type Side = (typeof readings.sides)[keyof typeof readings.sides];
export type Deck = {
  daily: Record<string, string>;
  sides: Record<string, Side>;
  language: Record<string, string>;
  positions: typeof readings.positions;
  interpretations: Record<string, string>;
};
export const deck: Deck = readings;
export const language = deck.language;
export const source = ({ file }: { file: string }) =>
  readFileSync('content/' + file, 'utf8')
    .replace(/\r\n/g, '\n')
    .trim();
export const html = (s: string) => marked.parse(s.replaceAll(origin + '/', '/'), { async: false });
export const blocks = (s: string) => s.split(/\n\n+/);
export const policy = (name: string) =>
  source({ file: 'compliance/en/' + name + '.md' }).replace(/^# .*?\n/, '');
