import { origin, pages } from '../lib/content';

export const GET = () =>
  new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      [...pages, {route:'/six-card-report'}].map(({ route }) => `  <url><loc>${origin}${route}</loc></url>`).join('\n') +
      '\n</urlset>\n',
    { headers: { 'Content-Type': 'application/xml' } },
  );
