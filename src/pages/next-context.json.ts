import { singleGuides } from '../lib/guides';

// Share existing illustrations without downloading all single-card topic text.
const pictures = Object.fromEntries(Object.entries(singleGuides).map(([key,guide])=>[key,guide.picture]));
export const GET = () => Response.json(pictures);
