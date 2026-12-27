# Random Tarot Card

A free English-language site for adults to explore 78 tarot cards, draw one card or use a three- or six-card spread. The browser handles draws, questions and optional saved readings. Sharing a link exposes the cards and directions to its recipients.

## Run locally

Use Node.js 24. Run **npm ci** and **npm run dev**. Run **npm test**, **npm run check**, **npm run build** and **npm run preview** to verify the static output.

## Hosting

Cloudflare Workers serves the static files in dist using wrangler.jsonc. The initial workers.dev version deliberately excludes search indexing while the custom domain and email are being set up. No server-side reading database, user accounts or advertising scripts are required.

## Credits

See [Sources and Credits](content/compliance/en/sources-and-credits.md) and the license notices in public for the illustrations, referenced data and fonts. Publishing this repository does not change those terms.
