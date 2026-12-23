# Headshot Scout AdSense readiness

> Historical audit. See [December 23 release guidance](RECOVERY.md) for current seller verification, testing and resubmission conditions.

Audit completed December 9, 2026 (New York time).

## Decision

The site is ready for a manual AdSense resubmission from a content, navigation and crawlability standpoint, subject to the account owner confirming site ownership and the ads.txt record in AdSense. Google makes the approval decision. AdSense ad scripts are inactive, and this work did not request a review. Before serving ads, review the account’s placement, privacy and applicable consent configuration, including Google’s certified CMP requirements where they apply.

## Baseline findings

- The live sitemap listed 257 URLs, including profiles with little beyond a name, service tags and a generic quote prompt. Some narrow location pages and small pagination tails offered limited standalone value.
- The repository held 200 providers, with 62 listed starting prices and 10 dated source-backed pricing records suitable for the initial session-price sample. Listings and verified evidence were useful individually, but the directory did not publish a comparable dataset or explain sample limits.
- Privacy returned HTTP 404, and the live site had no ads.txt file. AdSense scripts loaded across the homepage, generated templates and dynamic profiles.
- Website preview images, favicon and logo hotlinks, and older uploaded media had no documented display permission in the application. A working image URL or social preview metadata alone cannot establish permission.
- Favorites were session state. There was no budget calculator. The full external source check found eight HTTP 404s, ten HTTP 403s and five connection failures among 202 static source URLs.

## Improvements delivered

- Added the server-readable [NYC pricing report](https://headshotscout.com/guides/nyc-headshot-prices/) and [actor headshot guide](https://headshotscout.com/guides/actor-headshots/). The report aggregates one published individual USD session price per official website, includes dated source links and package inclusions, and reports the median and range for groups with at least three qualifying records. Quote-only, student-only, per-image, team and older-than-120-day observations are excluded. The report is rebuilt from bundled research and current D1 records when requested.
- Corrected Mozian Media’s changed package prices and added Emily Farthing’s priced actor package from her replacement portfolio page. The current sample contains 11 providers, with a $350 median and rates from $99 to $1,695. The labels explain that a session may be purpose-specific. The sample is concentrated in Manhattan or unspecified NYC, so Brooklyn and Queens remain too sparse for comparative price estimates. [Mozian Media pricing](https://mozianmedia.com/) · [Emily Farthing’s actor package](https://www.emilyfarthingart.com/portfolio-build)
- Added a budget calculator, purpose-and-budget matching, browser-persistent shortlists and clearer comparison details. Added optional analytics for comparison, shortlist use and calculator completion. The event code sends neither submitted fields nor entered budgets.
- Added [About](https://headshotscout.com/about/), [Methodology](https://headshotscout.com/methodology/), [Contact, corrections and removal](https://headshotscout.com/contact/), [Privacy](https://headshotscout.com/privacy/) and [Terms](https://headshotscout.com/terms/). The privacy page documents the browser shortlist, submission handling, services and analytics controls.
- Kept all provider records and public profile URLs. Applied noindex to sparse profiles, secondary copies, sparse collections and short pagination tails, and removed those URLs from the sitemap. Genuine canonical collections and pages with meaningful provider information remain eligible. Dynamic submissions use the same quality logic for their robots metadata and sitemap inclusion. Filter queries stay accessible with a noindex response.
- Confirmed working replacements for UDB Headshots, Match Production, James Maher and Emily Farthing. The previous UDB and Match prices became quote prompts pending evidence on a current source. Four remaining 404 provider links are suppressed on public listings, with the underlying records preserved for follow-up.
- Replaced media without documented display permission with initials. New uploads require an explicit rights attestation and editorial approval. Legacy files remain in D1 and public delivery is gated. Added the AdSense ownership meta tag and ads.txt entry using the existing publisher ID. Removed ad loaders, including on submitted profiles and error pages.
- Added a daily Cloudflare job for stale or undated prices, duplicate hosts, incomplete profiles and rotating source-link checks. The job logs flags without changing provider data. HTTP reachability is separate from verification of rates and package terms.

## Verification and remaining concerns

- All 52 automated tests passed. The production build audit checked 259 generated pages. The final live crawl checked 264 pages, including the 200 bundled profiles and five D1 profiles, with 117 sitemap URLs and 147 noindex pages. The checker found zero technical issues across the checks it ran, including status, canonical, indexability, sitemap membership, internal links, H1, JSON-LD and active ad scripts.
- Live checks confirmed genuine 404s, a noindex header on filtered directory URLs, the www redirect, the ads.txt record and a 404 for a legacy portfolio image without recorded permission. Requests using Googlebot and Mediapartners-Google user-agent strings received substantive pricing report HTML. These were simulated requests without access to Google's crawler infrastructure.
- At a 390px viewport, Edge rendered the report and directory without page-level horizontal overflow. A quote of $149 with two additional $30 edits and $10 other charges correctly calculated $219. Actor-and-$300 matching, shortlist persistence after reload, comparison and analytics gating before opt-in passed.
- Ten of the eleven report source URLs returned HTTP 200. Xanthe Elbrick’s official pricing page returned 403 to the scripted checker and remained available through the indexed source. External 403s and timeouts are flagged for follow-up. The final record audit identified 52 listed prices without dated evidence. These remain outside the research sample.
- Account-specific AdSense status, Search Console index coverage and post-deploy engagement have not been verified. Google’s recrawl and assessment are outside site-side testing. No historical traffic or review outcomes were inferred.

## Repeat the audit

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run audit:directory
npm.cmd run audit:directory -- --live --sources
npm.cmd run audit:directory -- --live --all-sources
```

The verified production Worker version is `05de58e5-4541-4025-b424-3b685a80e165`. The media migration adds a consent flag and preserves existing submissions. The previous D1 pricing rows for the two refreshed domains were exported before the update. Use the audit output and Worker logs to prioritize human review of flagged sources.

## Google policy references

- [Google Publisher Policies](https://support.google.com/adsense/answer/9335564)
- [AdSense content and user experience](https://support.google.com/adsense/answer/10015918)
- [Publisher policy on Search spam](https://support.google.com/publisherpolicies/answer/11035931)
- [Google Search spam policies](https://developers.google.com/search/docs/essentials/spam-policies)
- [AdSense site ownership verification and review](https://support.google.com/adsense/answer/7584263)
- [Google’s regional consent management requirements](https://support.google.com/adsense/answer/13554116)
