import { deck } from '../lib/content';
export const GET = () =>
  new Response(JSON.stringify(deck), { headers: { 'Content-Type': 'application/json' } });
