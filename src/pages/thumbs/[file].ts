import sharp from 'sharp';
import cards from '../../../content/cards.json';
import { previewFile, quality, widths } from '../../lib/previews';

export function getStaticPaths() {
  return cards.flatMap(({id}) => widths.map(width => ({
    params: {file: previewFile(id, width)}, props: {id, width},
  })));
}

export async function GET({props: {id, width}}: {props: {id: string; width: number}}) {
  const bytes = await sharp('public/cards/' + id + '.webp').resize(width).webp({quality}).toBuffer();
  return new Response(new Uint8Array(bytes), {headers: {'Content-Type':'image/webp'}});
}
