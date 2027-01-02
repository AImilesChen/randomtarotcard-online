# Cookie and Browser Storage Policy

Effective date **30 December 2026**

This policy explains how [randomtarotcard.online](https://randomtarotcard.online/) uses your browser while you draw, save or share cards. The site is operated by **mileschen**, an individual based in mainland China. See [Contact](/contact) for support options.

## What the different technologies do

A cookie is a small piece of information that a browser can send with a request to a website. A site can also use browser storage to keep a reading available when you return. Information in browser storage is not automatically sent with every page request. Scripts on the page can still read it.

You can draw a card without saving a history. A question you type stays in the open reading. The site does not put that text in a cookie, your saved reading or the link you copy.

## What the site uses

| Technology and provider | Purpose and information | Duration | Your control |
|---|---|---|---|
| Optional sign-in, __Host-rtc-login and __Host-rtc-member | A protected random session key and a sign-in indicator. Neither contains your email. | Up to seven days | Sign out in My Account or clear site cookies |
| Sign-in verification, __Host-rtc-email, __Host-rtc-oauth or __Host-rtc-challenge | Connects your sign-in attempt to this browser. | Up to ten minutes | Cleared on successful sign-in or expiry |
| Google Identity Services | Only when you start Google sign-in, Google provides the account chooser and can use its own cookies according to the [Google Privacy Policy](https://policies.google.com/privacy). | Managed by Google | Use email or buy as a guest |
| Essential first-party cookie, __Host-rtc | Recognizes this browser for private orders and report access. It stores a random identifier, without your question or email. | Up to 31 days | Clear site cookies to remove it. You may need an email link to regain access. |
| Birth card calculator, page memory only | Uses the date to calculate a card in your browser | Until you reset the tool or leave the page | Choose Calculate Another Date or leave the page |
| Current page memory, randomtarotcard.online | Keeps the current selection and optional question while you use the reading tool | Until the reading is reset or you leave the page, subject to browser tab restoration | Clear the text, reset the reading or close the page |
| Local storage, randomtarotcard.online | Saves ordered cards, directions, spread, time, version and a local reference when you confirm a save. For your own Daily Tarot draw, the saved copy also keeps the local draw date. Positions follow the card order. | Until you delete the reading, clear site data or your browser removes it | Delete a saved reading or clear site data |
| Local storage, randomtarotcard.online | Remembers your analytics choice and its expiry under rtc:analytics:v1 | The site honors the choice for 180 days | Change it in Analytics settings or clear site data |
| Tarot Journal, local storage | Separate guest and account journals. Keeps saved days, card directions, journal preferences and any notes you save with their reading focus. Card sync never uploads note text. | Until you delete entries or clear browser data | Open Tarot Journal → Storage & sync to pause local history or clear notes and entries. |
| Daily Tarot, local storage | Keeps one daily card, its direction and your device’s local date so you can revisit the draw | Replaced on your next local day’s draw or removed when you clear site data | Use the regular single draw to skip daily storage. Saved Readings are separate. |

Cloudflare may use cookies for security checks. See [Cloudflare’s cookie information](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/) for the purposes and lifetimes of these cookies.

**Card combinations, tab history.** Your browser can keep the selected cards and their directions in the current history entry. Start Over clears that selection. A link you already copied will still work.

## Optional analytics

Clarity is off on the combinations page.

Until you choose **Allow analytics**, the site does not start its own visitor counter or load Google Analytics, Microsoft Clarity or Ahrefs Web Analytics. Declining leaves all reading tools available. If you allow analytics, the following services can run on public pages.

- Our visitor counter uses a random browser identifier in local storage (`rtc:traffic:v1`) for up to 30 days. It measures visits and active time on eligible public pages. It is separate from sign-in and payment cookies. Declining analytics removes this identifier. See the [Privacy Policy](/privacy-policy) for retention details.
- [Google Analytics 4](https://support.google.com/analytics/answer/11397207) uses _ga and _ga_J8ZPZ2V208 to distinguish browsers and maintain sessions. This site requests a 180-day cookie lifetime, which may renew on visits.
- [Microsoft Clarity](https://learn.microsoft.com/en-us/clarity/setup-and-installation/cookie-list) uses _clck to recognize a browser and _clsk to group page views into session recordings. These typically last one year and one day respectively. See Microsoft's linked list for other cookies its domains may use. This site does not load Clarity on the [Money Tarot](/money-tarot) page.
- [Ahrefs Web Analytics](https://help.ahrefs.com/en/articles/10247870-about-ahrefs-web-analytics) measures traffic without setting analytics cookies.

The [birth card calculator](/birth-tarot-card) does not run these services or save your date. Your browser may independently restore tabs or form fields.

Open **Analytics settings** in the footer of the [home page](/) and select **Decline** to withdraw consent. If analytics is running, the page reloads to stop the scripts, so save any reading you want to keep first. The site attempts to remove its Google Analytics and Clarity cookies. Your browser controls cookies on other domains. Clearing site data also clears browser-only readings. It leaves account copies intact.

## Sharing is separate from browser storage

Opening a saved reading puts a reference after #saved= in the address bar. It looks up a record in this browser profile or, for a synced reading, in your signed-in account. Choosing Save to account stores your spread and cards on the server without the question. Remove those copies from Saved Readings in [My Account](/my-account). A link made with Share Reading contains card information after #reading= so another browser can display the draw. A browser, clipboard, messaging app or person receiving the link may keep a copy. Clearing this site's storage does not remove those copies or your browser's separate browsing history.

## How to manage your choices

You can delete a reading in the history section. To clear all local records, open your browser's site data or privacy settings, find **randomtarotcard.online** and remove its stored data. Repeat this in each browser profile you use. If you use a shared device, remove local records before leaving it.

Blocking storage can prevent saved readings from appearing on your next visit. Private browsing and browser cleanup can also remove them. If a security check needs a cookie, blocking it may prevent the check from completing.

For details about technical requests and privacy rights, see the [Privacy Policy](https://randomtarotcard.online/privacy-policy).
