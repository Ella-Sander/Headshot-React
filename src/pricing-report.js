import { buildResearchIndex, websiteHost } from './directory-utils.js';
import { escapeHtml as esc, photographerProfilePath } from './seo.js';

export const PRICE_REPORT_PATH = '/guides/nyc-headshot-prices/';
export const ACTOR_GUIDE_PATH = '/guides/actor-headshots/';
const money = amount => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(amount);
const generalSession = model => ['per_session', 'per session'].includes(model);
const nyc = new Map([['New York', 'Manhattan / NYC unspecified'], ['Brooklyn', 'Brooklyn'], ['Queens', 'Queens'], ['Bronx', 'Bronx'], ['Staten Island', 'Staten Island']]);

export function priceSample(providers, evidence = [], now = Date.now()) {
  const research = buildResearchIndex(evidence);
  const byHost = new Map();
  for (const provider of providers) {
    const host = websiteHost(provider.source);
    if (provider.sourceUnavailable || !nyc.has(provider.city) || !host || /^(photographer\.org|bwayheadshots\.com)$/.test(host)) continue;
    const current = research[host]?.pricing?.['starting-price'];
    const price = current?.price;
    const bundled = provider.pricingResearch;
    const liveVerified = price?.status === 'verified' && current.currency?.status === 'verified' &&
      current.currency.value === 'USD' && current.pricing_model?.status === 'verified' && generalSession(current.pricing_model.value);
    if (current && !liveVerified) continue;
    if (!current && !(bundled && generalSession(bundled.pricingModel) && provider.startingPriceCurrency === 'USD')) continue;
    const amount = liveVerified ? price.value : provider.startingPrice;
    const date = liveVerified ? price.verifiedAt : bundled.verifiedAt;
    const source = liveVerified ? price.sourceUrl : bundled.sourceUrl;
    const checked = Date.parse(date);
    if (amount == null || amount === '' || !Number.isFinite(Number(amount)) || Number(amount) <= 0 ||
      !/^https?:\/\//i.test(source || '') || !Number.isFinite(checked) || checked > now || now - checked > 120 * 86400000) continue;
    const pkg = provider.packages?.find(p => p.price === Number(amount) && p.sourceUrl === source && p.verifiedAt === date);
    const entry = { provider, place: nyc.get(provider.city), amount: Number(amount), date, source, pkg };
    if (!byHost.has(host) || byHost.get(host).date < date) byHost.set(host, entry);
  }
  return [...byHost.values()].sort((a, b) => a.amount - b.amount);
}

export function priceReport(providers, evidence = [], now = Date.now()) {
  const rows = priceSample(providers, evidence, now);
  const summary = subset => {
    if (!subset.length) return 'No qualifying records';
    if (subset.length < 3) return 'Too few records for a group estimate';
    const middle = Math.floor(subset.length / 2);
    const median = subset.length % 2 ? subset[middle].amount : (subset[middle - 1].amount + subset[middle].amount) / 2;
    const mean = subset.reduce((sum, row) => sum + row.amount, 0) / subset.length;
    return money(mean) + ' average · ' + money(median) + ' median · ' + money(subset[0].amount) + ' to ' + money(subset.at(-1).amount);
  };
  const specialties = ['Actor headshots', 'Business headshots', 'Personal branding', 'Team headshots'];
  const breakdown = (labels, match) => labels.map(label => {
    const subset = rows.filter(row => match(row, label));
    return `<tr><th scope="row">${esc(label)}</th><td>${subset.length}</td><td>${summary(subset)}</td></tr>`;
  }).join('');
  const table = (caption, body) => `<div class="table-scroll" tabindex="0" role="region" aria-label="${esc(caption)}"><table><caption>${esc(caption)}</caption><thead><tr><th scope="col">Group</th><th scope="col">Providers</th><th scope="col">Starting session price</th></tr></thead><tbody>${body}</tbody></table></div>`;
  return `<section id="price-data" aria-labelledby="price-sample"><h2 id="price-sample">Verified starting prices</h2>
    <p><strong>${rows.length} qualifying providers.</strong> ${summary(rows)}. Calculated ${new Date(now).toISOString().slice(0,10)} UTC.</p>
    ${rows.length < 3 ? '' : `<h3>How many starting fees fit your budget?</h3>
    <ul><li>Under $300 — ${rows.filter(r => r.amount < 300).length}</li>
    <li>$300 to under $500 — ${rows.filter(r => r.amount >= 300 && r.amount < 500).length}</li>
    <li>$500 or more — ${rows.filter(r => r.amount >= 500).length}</li></ul>
    <p>Each website counts equally. The average divides total fees by provider count. The median is the middle fee (or the mean of the middle two), so a single expensive session affects it less. Estimates require at least three providers.</p>
    <a href="/?budget=300#directory">Browse packages up to $300</a> · <a href="#budget-calculator">Calculate your total with extras</a>`}
    <p>This is a sample of published NYC rates available in our records, with one entry per official website. We use public individual USD session prices with a dated source check within 120 days. An entry may apply to a particular purpose or package, such as an actor session, a LinkedIn session, or a one-look emergency appointment. We exclude quote-only, ambiguous, student-only, per-image and team rates. Rates vary in what they include. The sample favors providers who publish prices and cannot estimate the cost of every NYC session.</p>
    ${table('By listed location', breakdown([...new Set(nyc.values())], (row, label) => row.place === label))}
    <p>The Manhattan / NYC unspecified group includes listings labeled New York even where the borough is unclear. Sparse groups are shown without price estimates.</p>
    ${table('By listed specialty', breakdown(specialties, (row, label) => row.provider.specialties.includes(label)))}
    <p>Providers can appear in several specialty groups. These rows compare the sampled individual rate for each provider. Ask for a quote for your own specialty, especially for teams.</p>
    <h2>Affordable NYC headshots by starting fee</h2>
    <p>We count explicitly stated looks only. Confirm how wardrobe changes count. The table is ordered by entry price. Compare what the starting fee buys before choosing a photographer. Where the dated record leaves deliverables unclear, get a written quote for the finished images you need.</p>
    ${rows.length ? `<div class="table-scroll" tabindex="0" role="region" aria-label="Verified provider rates"><table><caption>Provider rates and sources</caption><thead><tr><th scope="col">Photographer</th><th scope="col">Starting price</th><th scope="col">Looks</th><th scope="col">Package details</th><th scope="col">Source checked</th></tr></thead><tbody>${rows.map(({ provider, amount, date, source, pkg }) =>
      `<tr><th scope="row"><a href="${photographerProfilePath(provider)}">${esc(provider.name)}</a></th><td>${money(amount)}</td><td>${esc(pkg?.looks ?? (/^one look$/i.test(pkg?.name) ? 1 : pkg?.summary?.match(/\b(one|[1-9]\d*) looks?\b/i)?.[1] || "Ask"))}</td><td>${pkg ? esc(pkg.name + ' · ' + pkg.summary) : 'Confirm included images and retouching.'}</td><td><a href="${esc(source)}"><time datetime="${esc(date)}">${esc(date)}</time></a></td></tr>`).join('')}</tbody></table></div>` : '<p>There are currently no records that meet the report criteria.</p>'}</section>`;
}
