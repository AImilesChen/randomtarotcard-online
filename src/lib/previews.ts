// Static previews only. Full readings, detail views and zoom retain the source art.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import cards from '../../content/cards.json';

export const widths = [128, 208] as const;
export const quality = 78;
const versions = new Map(cards.map(({id}) => [id, createHash('sha256')
  .update('preview-v1-' + quality).update(readFileSync('public/cards/' + id + '.webp')).digest('hex').slice(0,12)]));
export function previewFile(id: string, width: number) {
  const version = versions.get(id);
  if (!version) throw Error('Unknown card preview ' + id);
  return version + '-' + width + '.webp';
}
export function thumbnail(id: string, size: number) {
  const [small, medium] = widths.map(w => '/thumbs/' + previewFile(id, w));
  if (size <= 64) return { src: small };
  return { src: small, srcset: medium + ' 2x' };
}
export function preview(id: string, size: number) {
  const [small, medium] = widths.map(w => '/thumbs/' + previewFile(id, w));
  return {
    srcset: small + ' 128w, ' + medium + ' 208w',
    sizes: size + 'px', decoding: 'async' as const,
  };
}
