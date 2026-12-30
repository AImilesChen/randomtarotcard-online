import { dataVersion, readingFiles } from '../../../lib/reading-files';
export function getStaticPaths() {
  return [...readingFiles.keys()].map(file => ({params: {version: dataVersion, file}}));
}
export function GET({params}: {params: {file: string}}) {
  return new Response(readingFiles.get(params.file), {headers: {'Content-Type':'application/json'}});
}
