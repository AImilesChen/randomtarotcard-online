// Plain text only. Each single reading uses the side that was actually drawn.
export type SingleTopic = { reading: string; practice: string };
export type SingleGuide = {
  story: string;
  pictureQuestion: string;
  picture: string;
  love: SingleTopic;
  career: SingleTopic;
  money: SingleTopic;
};
export const areas = ['love', 'career', 'money'] as const;

export function validateGuides(input: unknown, ids: Set<string>) {
  const guides = input as Record<string, SingleGuide>;
  const plain = (s: unknown) => typeof s === 'string' && s.trim() && !/[<>]/.test(s);
  if (!guides || Object.keys(guides).length !== ids.size * 2) throw Error('Incomplete single readings');
  for (const id of ids) for (const orientation of ['upright','reversed']) {
    const g = guides[id + ':' + orientation];
    if (!g || !plain(g.story) || !plain(g.picture) || !plain(g.pictureQuestion) ||
      areas.some(k => !plain(g[k]?.reading) || !plain(g[k]?.practice))) throw Error('Invalid reading');
  }
  return guides;
}
