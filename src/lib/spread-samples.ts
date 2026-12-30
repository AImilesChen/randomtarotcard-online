import data from '../../content/reports/spread-samples.json';
import { spreads, type Spread } from './model';

type Short = Exclude<Spread,'six'>;
const ids = new Set(data.map(s => s.id));
if (ids.size !== data.length || ids.size !== Object.keys(spreads).length-1 ||
    data.some(s => s.id === 'six' || !Object.hasOwn(spreads,s.id))) throw Error('Invalid spread samples');
export const spreadSamples = data.map(s => ({
  ...s, id:s.id as Short, hook:s.ask, question:s.title, art:s.cards.map((_,i) => i),
}));
