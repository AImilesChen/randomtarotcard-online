# Random Tarot Card

A free English-language site for adults to explore 78 tarot cards, draw one card or use a three- or six-card spread. The browser handles draws, questions and optional saved readings. Sharing a link exposes the cards and directions to its recipients.

## Run locally

Use Node.js 24. Run **npm ci** and **npm run dev**. Run **npm test**, **npm run check**, **npm run build** and **npm run preview** to verify the static output.

## Six-card reading

The six-card decision spread and Free Reading share the same positions, order and three paired interpretations. On the six-card page the selected focus changes the examples. The optional question stays in memory unless the reader explicitly adds it to checkout. Four illustrated examples live in content/en/six-card.md and src/components/SixGuide.astro. After **npm run build**, run **node test/six-browser.mjs** for offline coverage of the readings and simulated checkout. Set CHROME_PATH for a local Chromium executable and optionally SIX_SHOTS for screenshots.

The HTML cache rules opt out of automatic Cloudflare beacon injection while leaving CSP intact. Keep the rules aligned with content/routes.json. Verify the no-transform response directive and the absence of the injected script again at the production edge. Font CSS uses Latin WOFF2 subsets of the original variable fonts in public/fonts. Keep the OFL notices with the originals and subsets.

## Single readings

The one-card result and 78 static guides share editorial copy in content/one-card.json, the card Markdown and the existing practice prompts. The build produces /single-readings.json. Only single draws request it, alongside /deck.json. The daily, yes/no and positional readings keep their own formats. The optional GA4 events single_topics_viewed and single_practice_viewed measure section visibility on opted-in original draws, without a card ID or direction.

## Hosting

Daily Tarot at /daily-tarot keeps a single card and local calendar date in this browser. An explicit save keeps a separate history entry. The deck includes 156 daily actions and 1,404 position interpretations across three- and six-card spreads. Run **node test/check-build.mjs** after building to verify the 98 public pages.

Tarot Card Combinations at /tarot-card-combinations uses two different cards and independent orientations. See content/combinations for 156 directional cues, 55 thematic links and 24 pairs with four dedicated texts each. A single static JSON response serves all 12,012 states. The tool keeps its own tab history and never writes to Saved Readings. To exercise the picker, set BASE_URL to your local preview, set CHROME_PATH if needed and run **node test/combinations-browser.mjs**.

The /birth-tarot-card calculator uses a single-card digit sum, stopping at 22 (The Fool). Its 20 possible outcomes and two additional study notes are in content/birth-cards.json. The site never stores or transmits the date. This page excludes optional analytics and replay even after prior consent.

The /tarot-spreads guide compares six layouts. Money Tarot at /money-tarot uses money3 and 468 spending reflections from /money-readings.json. It accepts no financial inputs and excludes Clarity even after analytics consent. Career Tarot at /career-tarot uses career3 and its own 468 position readings in /career-readings.json. The /love-tarot tool uses the love3 spread and loads 468 additional readings from /love-readings.json only when revealing or restoring a love reading. Each row follows the slot order in src/lib/model.ts. The three spread loads /three-context.json on reveal to combine 468 past, present and future phrases with the selected card meanings. The standalone tool, Free Reading, saved readings and v1.three links use the same interpretation. If the extra data is unavailable, the original position meanings remain available with a retry button.

Optional analytics require consent on the production origin. Question pages, saved and shared links, and unknown query parameters are excluded. Daily restores and draws on a different date are separate events. See the privacy and storage policies for details.

Cloudflare Workers serves the static files in dist using wrangler.jsonc. The single-card home page and the configurable /tarot-card-generator share the same deck. Existing reading links still open on the home page. The sitemap lists canonical production URLs from content/routes.json. The workers.dev hostname is excluded from indexing via public/_headers. No server-side reading database, user accounts or advertising scripts are required.

## Credits

See [Sources and Credits](content/compliance/en/sources-and-credits.md) and the license notices in public for the illustrations, referenced data and fonts. Publishing this repository does not change those terms.
