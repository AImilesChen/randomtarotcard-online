import faces from '../../content/combinations/faces.json';
import bridges from '../../content/combinations/bridges.json';
import featured from '../../content/combinations/featured.json';
import { ids, deck } from '../lib/content';
import { validatePairs } from '../lib/combinations';

export const GET = () => {
  for (const key of Object.keys(faces)) if (!deck.sides[key]) throw Error('Unknown face ' + key);
  return Response.json(validatePairs({ faces, bridges, featured }, new Set(ids)));
};
