import timeline from '../../content/three-card.json';
import { ids } from '../lib/content';
import { validateTimeline } from '../lib/timeline';

export const GET = () => Response.json(validateTimeline(timeline, new Set(ids)));
