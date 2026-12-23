import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { photographers } from '../src/data/photographers.js';
import { DIRECTORY_PATH, HOME_DESCRIPTION, HOME_HEADING, HOME_TITLE, SITE_ORIGIN, SPECIALTY_LINKS, photographerInitials, photographerLocation, escapeHtml as esc, photographerProfilePath, shareImageMetadata, socialMetadata } from '../src/seo.js';

import { editorialPages, resourceLinks, trustLinks } from '../src/editorial-pages.js';
import { directoryProfileIndexable } from '../src/seo.js';

import { config, choose } from '../public/placements.js';

function guideResource(canonical) {
  const path = new URL(canonical).pathname;
  if (path === '/privacy/') return '<script type="module" src="/placements.js"></script>';
  if (!path.startsWith('/guides/') || !choose(config, path, 0)) return '';
  return `<section class="seo-panel" id="ad-choices"></section>
    <aside class="seo-panel" id="guide-resource" style="margin:2rem auto;max-width:42rem;text-align:center;padding:12px;min-height:312px;display:grid;place-content:center">
    <div><h2>Before you book</h2><p>Ask for a written total covering the session, extra looks, final edits and usage rights. Check the delivery date against your next audition.</p>
    <a href="/#directory">Compare photographers side by side</a></div></aside><script type="module" src="/placements.js"></script>`;
}

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '../dist/client');
const directoryPath = DIRECTORY_PATH;
const pageSize = 21;
const configuredSiteUrl = process.env.SITE_URL || process.env.PUBLIC_SITE_URL;
const parsedSiteUrl = new URL(configuredSiteUrl || SITE_ORIGIN);
if (!['https:', 'http:'].includes(parsedSiteUrl.protocol) || parsedSiteUrl.username || parsedSiteUrl.password || parsedSiteUrl.pathname !== '/' || parsedSiteUrl.search || parsedSiteUrl.hash) {
  throw new Error('SITE_URL must be the public site origin only, for example https://headshotscout.com');
}
const siteUrl = parsedSiteUrl.origin;

const cleanText = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const slug = value => cleanText(value).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const absolute = urlPath => `${siteUrl}${urlPath}`;
const providerPath = photographerProfilePath;
const providerUrl = provider => absolute(providerPath(provider));
const categories = [
  { slug: '', title: 'NYC-Area Headshot Photographers', itemName: 'NYC-area headshot photographers', description: `Compare ${photographers.length} headshot photographers and studios serving New York City and its surrounding metro area. Browse actor, corporate, executive, team, and personal-brand sessions, with published prices and package details where available.`, filter: () => true },
  { slug: 'actor-headshots', title: 'NYC Actor Headshot Photographers', itemName: 'actor headshot photographers', description: 'Find actor headshot photographers serving New York City and the metro area. Compare published prices, number of looks, and retouched images. Check whether the session fee includes your final images.', filter: p => p.specialties.includes('Actor headshots') },
  { slug: 'business-headshots', title: 'NYC Business & LinkedIn Headshots', itemName: 'business and executive headshot photographers', description: 'Compare professional business and executive headshot photographers serving New York City and nearby communities. Compare studio and on-location sessions for LinkedIn profiles, company bios, and executive portraits.', filter: p => p.specialties.includes('Business headshots') },
  { slug: 'team-headshots', title: 'NYC Corporate & Team Headshots', itemName: 'corporate and team headshot photographers', description: 'Explore NYC-area photographers offering corporate and team headshots. Compare in-office setups and group rates. Ask how travel, extra employees, and matching future portraits are priced.', filter: p => p.specialties.includes('Team headshots') },
  { slug: 'personal-branding', title: 'NYC Personal Branding Photographers', itemName: 'personal branding photographers', description: 'Find photographers serving New York City and the metro area for professional headshots and personal-brand portraits. Compare studio and location options. Check how many looks and final images are included for your website and marketing.', filter: p => p.specialties.includes('Personal branding') },
];

const escJson = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
const breadcrumbSchema = entries => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: entries.map((entry, index) => ({ '@type': 'ListItem', position: index + 1, name: entry.name, item: absolute(entry.path) })),
});
const schemaScript = schemas => `<script type="application/ld+json">${escJson(schemas)}</script>`;
const truncate = (value, max = 170) => {
  const text = cleanText(value);
  return text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
};

const builtIndex = await readFile(path.join(dist, 'index.html'), 'utf8');
const analyticsSnippets = builtIndex.match(/<!-- Cloudflare Web Analytics -->[\s\S]*?<!-- End Cloudflare Web Analytics -->/g) || [];
if (analyticsSnippets.length !== 1) throw new Error(`Expected exactly one Cloudflare Web Analytics snippet in the root HTML, found ${analyticsSnippets.length}.`);
const analyticsSnippet = analyticsSnippets[0];
const sharedLinks = (builtIndex.match(/<link\b[^>]*>/g) || []).filter(tag => /rel="stylesheet"|rel="preconnect"|rel="icon"|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(tag)).join('\n    ');
const staticStyle = `<style>
  :root{font-family:'DM Sans',Arial,sans-serif;color:#242c26;background:#f7f7f4;font-synthesis:none;text-rendering:optimizeLegibility;--green:#264b3b;--line:#e8e8e1;--paper:#fff}*{box-sizing:border-box}body{margin:0;line-height:1.6}.seo-shell{max-width:1120px;margin:auto;padding:0 24px}.seo-header,.seo-footer{padding:20px 24px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center}.seo-header a,.seo-footer a{color:var(--green)}.seo-brand{font-weight:800;font-size:20px;text-decoration:none;color:#242c26!important}.seo-main{padding:44px 0 64px}.seo-main h1{font:700 clamp(32px,5vw,52px)/1.1 Manrope,Arial,sans-serif;letter-spacing:-1.5px}.seo-main h2{font:600 25px/1.2 Manrope,Arial,sans-serif}.seo-intro{max-width:760px;color:#59635b}.seo-breadcrumbs{font-size:13px;color:#6d766e}.seo-breadcrumbs a{color:var(--green)}.seo-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:26px 0}.seo-card,.seo-panel{background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:18px}.seo-card h2{font-size:19px;margin:0 0 5px}.seo-card a,.seo-profile-link{color:var(--green);font-weight:700}.seo-card p,.seo-muted{color:#626b63;font-size:14px}.seo-tags{display:flex;flex-wrap:wrap;gap:6px;padding:0;list-style:none}.seo-tags li{background:#f0f2ec;border-radius:999px;padding:4px 9px;font-size:12px}.seo-pagination{display:flex;flex-wrap:wrap;gap:8px;margin:28px 0}.seo-pagination a,.seo-pagination strong{padding:8px 11px;border:1px solid #dfe3d8;border-radius:5px;color:var(--green);text-decoration:none}.seo-pagination strong{background:var(--green);color:#fff}.seo-monogram{width:180px;height:110px;display:grid;place-items:center;background:#eaf0e6;color:#294e40;border-radius:8px;font-size:36px;font-weight:700;flex:none}.seo-monogram[hidden]{display:none}.seo-price{font-size:21px!important;color:#294e40!important;margin:10px 0}.seo-action{display:inline-block;background:#294e40;color:white!important;padding:8px 14px;border-radius:6px;text-decoration:none}.seo-logo{width:180px;height:110px;object-fit:contain;background:#fff;border:1px solid var(--line);border-radius:6px;padding:8px}.seo-profile-top{display:flex;gap:24px;align-items:center}.seo-package{border-top:1px solid var(--line);padding:14px 0}.seo-links{display:flex;gap:15px;flex-wrap:wrap;margin:20px 0}.seo-footer{border-top:1px solid var(--line);border-bottom:0;font-size:13px;flex-wrap:wrap}@media(max-width:720px){.seo-grid{grid-template-columns:1fr}.seo-profile-top{align-items:flex-start;flex-direction:column}.seo-header{padding:16px 24px}}
  .seo-card .seo-monogram{width:100%;height:180px;margin-bottom:14px}.seo-monogram img{width:100%;height:100%;min-height:0;min-width:0;border-radius:8px}.seo-monogram:has(img){display:block}
  .seo-main{overflow-wrap:anywhere}.table-scroll{overflow:auto;margin:1rem 0}.table-scroll table{border-collapse:collapse;width:100%;min-width:420px}.table-scroll :is(th,td){text-align:left;vertical-align:top;border-bottom:1px solid var(--line);padding:.6rem}.table-scroll caption{text-align:left;font-weight:700}.seo-header{gap:.7rem;flex-wrap:wrap}#budget-calculator,.match-form{display:grid;gap:.75rem;max-width:34rem}#budget-calculator label,.match-form label{display:grid;gap:.2rem}#budget-calculator input,.match-form :is(input,select){width:100%;padding:.5rem} .seo-main a:focus-visible{outline:2px solid #264b3b;outline-offset:2px}
  </style>`;
const documentHtml = ({ title, description, canonical, body, schemas, indexable = true }) => `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#f7f7f4"><title>${esc(title)}</title><meta name="description" content="${esc(truncate(description, 180))}"><meta name="robots" content="${indexable ? 'index,follow,max-image-preview:large' : 'noindex,follow'}"><link rel="canonical" href="${esc(canonical)}">${socialMetadata(title, truncate(description, 180), canonical)}
    <script src="/site-tools.js" defer></script>
    ${sharedLinks}${staticStyle}${schemas.map(schemaScript).join('\n')}
  </head><body><header class="seo-header"><a class="seo-brand" href="/">Headshot Scout</a><nav aria-label="Main navigation"><a href="${directoryPath}">Browse photographers</a> · ${resourceLinks}</nav></header><main class="seo-shell seo-main">${body}${guideResource(canonical)}</main><footer class="seo-footer"><a href="/">Headshot Scout</a><a href="${directoryPath}">All NYC-area headshot photographers</a><nav aria-label="Site information">${trustLinks}</nav></footer>${analyticsSnippet}</body></html>`;

const makeCrumbs = (label, currentPath) => breadcrumbSchema([
  { name: 'Home', path: '/' },
  { name: 'NYC-area headshot photographers', path: directoryPath },
  ...(currentPath === directoryPath ? [] : [{ name: label, path: currentPath }]),
]);
const locationCounts = new Map();
for (const provider of photographers) locationCounts.set(provider.city, (locationCounts.get(provider.city) || 0) + 1);
const locationPages = [...locationCounts.entries()].filter(([, count]) => count >= 4).map(([name, count]) => ({
  name,
  path: `/areas/${slug(name)}/headshot-photographers/`,
  description: `Browse ${count} photographers listed in ${name}. Compare specialties and published starting prices, then check each profile for studio and on-location options.`,
  providers: photographers.filter(provider => provider.city === name),
}));

const neighborhoodGroups = new Map();
for (const provider of photographers) {
  if (!['New York', 'Brooklyn', 'Queens', 'Bronx', 'Staten Island'].includes(provider.city)) continue;
  if ([provider.city, 'New York City'].includes(provider.neighborhood)) continue;
  const key = slug(provider.neighborhood);
  const group = neighborhoodGroups.get(key) || [];
  group.push(provider);
  neighborhoodGroups.set(key, group);
}
const neighborhoodPages = [...neighborhoodGroups].filter(([, providers]) => providers.length >= 4).map(([key, providers]) => {
  const { neighborhood: name } = providers[0];
  return { name, path: `/areas/${key}/headshot-photographers/`, providers,
    description: `Compare ${providers.length} headshot photographers listed in ${name}. Browse specialties, studio and on-location options, and published starting prices where available.` };
});
const areaPages = [...locationPages, ...neighborhoodPages];
const collectionLinks = `<nav class="seo-links" id="browse-by-area" aria-label="Browse by specialty or area">${categories.filter(category => category.slug).map(category => `<a href="${directoryPath}${category.slug}/">${esc(category.title)}</a>`).join('')}${areaPages.map(area => `<a href="${area.path}">${esc(area.name)}</a>`).join('')}</nav>`;

const profileSchema = provider => ({
  '@context': 'https://schema.org', '@type': 'Organization',
  name: provider.name,
  ...(provider.sourceUnavailable ? {} : { url: provider.source }),
  description: provider.description,
  areaServed: [provider.neighborhood, provider.city].filter(Boolean),
  knowsAbout: provider.specialties,
  ...(provider.instagramUrl ? { sameAs: [provider.instagramUrl] } : {}),
});
const priceText = (value, currency = 'USD') => value == null ? 'Contact for current pricing' : new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 0 }).format(Number(value));
const startingPriceText = provider => provider.startingPrice == null
  ? priceText(provider.startingPrice, provider.startingPriceCurrency || 'USD')
  : `Starting at ${priceText(provider.startingPrice, provider.startingPriceCurrency || 'USD')}`;
const logoMarkup = provider => `<span data-preview-source="${esc(provider.previewSource || provider.source)}" data-preview-fallback="${esc(provider.websitePreviewUrl || '')}" data-provider-logo="${esc(provider.logoUrl || '')}" class="seo-monogram" aria-hidden="true">${esc(photographerInitials(provider.name))}</span>`;
const providerBody = provider => {
  const pkgMarkup = provider.packages.filter(pkg => pkg.price != null || pkg.sourceUrl || pkg.editedImages).map(pkg => {
    const retouching = pkg.includesRetouched === true ? 'Retouching included.' : pkg.includesRetouched === false ? 'Retouching not included.' : 'Retouching not specified.';
    return `<div class="seo-package"><strong>${esc(pkg.name)}</strong> <b>· ${esc(priceText(pkg.price, pkg.currency || 'USD'))}</b><p>${esc(pkg.summary || 'Ask the provider for package details.')}</p>${pkg.editedImages ? `<p>${esc(pkg.editedImages)} final edited image${pkg.editedImages === 1 ? '' : 's'} listed. ${retouching}</p>` : `<p>${retouching}</p>`}${pkg.sourceUrl ? `<p class="seo-muted"><a href="${esc(pkg.sourceUrl)}" rel="nofollow noopener">Package source ↗</a>${pkg.verifiedAt ? ` · Verified ${esc(pkg.verifiedAt)}` : ''}</p>` : ''}</div>`;
  }).join('');
  const source = provider.sourceUnavailable ? '<span>Provider website unavailable. <a href="/contact/">Suggest a current source</a>.</span>'
    : `<a class="seo-action" href="${esc(provider.source)}" rel="nofollow noopener">Official website ↗</a>`;
  const links = source + (provider.instagramUrl ? `<a href="${esc(provider.instagramUrl)}" rel="nofollow noopener">Instagram ↗</a>` : '');
  const priceSource = provider.pricingResearch?.sourceUrl
    ? `<p class="seo-muted">Verified ${esc(provider.pricingResearch.verifiedAt)} · <a href="${esc(provider.pricingResearch.sourceUrl)}" rel="nofollow noopener">Pricing source ↗</a></p>`
    : '';
  return `<nav class="seo-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="${directoryPath}">Photographers</a> / <span>${esc(provider.name)}</span></nav>
    <div class="seo-profile-top">${logoMarkup(provider)}<div><p class="seo-muted">${esc(photographerLocation(provider.neighborhood, provider.city))}</p><h1>${esc(provider.name)}</h1><p class="seo-muted">${esc(provider.subtitle)}</p><p class="seo-price"><strong>${esc(startingPriceText(provider))}</strong></p><div class="seo-links">${links}</div></div></div>
    <section class="seo-panel"><h2>Headshot services</h2><p>${esc(provider.description)}</p><ul class="seo-tags">${provider.specialties.map(tag => `<li>${esc(tag)}</li>`).join('')}</ul><p class="seo-muted">Confirm the session fee, final image count and retouching directly before booking.</p>${priceSource}<p><strong>Session options:</strong> ${esc(provider.settings.join(', ') || 'Ask the photographer')}</p></section>
    <section class="seo-panel"><h2>Packages & session details</h2>${pkgMarkup || '<p>Contact the photographer for package information.</p>'}</section>
    <nav class="seo-links" aria-label="Related pages"><a href="${directoryPath}">Browse all NYC-area headshot photographers</a>${categories.filter(category => category.slug && category.filter(provider)).map(category => `<a href="${directoryPath}${category.slug}/">More ${esc(category.itemName)}</a>`).join('')}${areaPages.filter(area => area.providers.includes(provider)).map(area => `<a href="${area.path}">More photographers in ${esc(area.name)}</a>`).join('')}</nav>`;
};

const allPages = [];
const renderCollectionPage = async ({ title, description, currentPath, entries, categoryLabel }) => {
  const eligible = currentPath === directoryPath || entries.length >= 8;
  const countPages = Math.max(1, Math.ceil(entries.length / pageSize));
  for (let page = 1; page <= countPages; page++) {
    const urlPath = page === 1 ? currentPath : `${currentPath}page/${page}/`;
    const visible = entries.slice((page - 1) * pageSize, page * pageSize);
    const indexable = eligible && (page === 1 || visible.length >= 4);
    const pageTitle = page === 1 ? `${title} | Headshot Scout` : `${title} — Page ${page} | Headshot Scout`;
    const pageDescription = page === 1 ? description : `Page ${page} of ${countPages}. Compare ${visible.length} listings for ${categoryLabel.toLowerCase()}, with neighborhoods, specialties, and published starting prices where available.`;
    const cards = visible.map(provider => `<article class="seo-card">${logoMarkup(provider)}<h2><a href="${providerPath(provider)}">${esc(provider.name)}</a></h2><p>${esc(photographerLocation(provider.neighborhood, provider.city))} · ${esc(provider.settings.join(' / '))}</p><ul class="seo-tags">${provider.specialties.slice(0, 4).map(tag => `<li>${esc(tag)}</li>`).join('')}</ul><p class="seo-price"><strong>${esc(startingPriceText(provider))}</strong></p>${provider.featuredPackage?.summary && provider.featuredPackage.price === provider.startingPrice && provider.startingPrice != null ? `<p>${esc(truncate(provider.featuredPackage.summary, 115))}</p>` : ''}${provider.pricingResearch?.sourceUrl ? `<p class="seo-muted">Price checked ${esc(provider.pricingResearch.verifiedAt)} · <a href="${esc(provider.pricingResearch.sourceUrl)}" rel="nofollow noopener">source ↗</a></p>` : ''}<a href="${providerPath(provider)}">View profile</a></article>`).join('');
    const pageLinks = Array.from({ length: countPages }, (_, index) => {
      const n = index + 1;
      const target = n === 1 ? currentPath : `${currentPath}page/${n}/`;
      return n === page ? `<strong aria-current="page">${n}</strong>` : `<a href="${target}" aria-label="Page ${n}">${n}</a>`;
    }).join('');
    const prevLink = page > 1 ? `<a rel="prev" href="${page === 2 ? currentPath : `${currentPath}page/${page - 1}/`}">Previous page</a>` : '';
    const nextLink = page < countPages ? `<a rel="next" href="${currentPath}page/${page + 1}/">Next page</a>` : '';
    const priced = entries.filter(provider => provider.startingPrice != null).length;
    const body = `<nav class="seo-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>${esc(categoryLabel)}</span></nav><h1>${esc(title)}${page > 1 ? ` — Page ${page}` : ''}</h1><p class="seo-intro">${esc(description)}</p><p class="seo-muted">${entries.length} listings · ${priced} with a listed starting price. <a href="/guides/nyc-headshot-prices/">See the dated pricing sample</a>.</p><section aria-label="${esc(categoryLabel)} listings"><div class="seo-grid">${cards}</div></section><nav class="seo-pagination" aria-label="Directory pages">${prevLink}${pageLinks}${nextLink}</nav>${currentPath === directoryPath && page === 1 ? collectionLinks : ''}`;
    const itemList = { '@context': 'https://schema.org', '@type': 'ItemList', name: title, numberOfItems: visible.length, itemListElement: visible.map((provider, index) => ({ '@type': 'ListItem', position: (page - 1) * pageSize + index + 1, name: provider.name, url: providerUrl(provider) })) };
    const target = path.join(dist, urlPath.replace(/^\//, ''), 'index.html');
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, documentHtml({ title: pageTitle, description: pageDescription, canonical: absolute(urlPath), body, indexable, schemas: [itemList, makeCrumbs(categoryLabel, urlPath)] }));
    if (indexable) allPages.push(urlPath);
  }
};

for (const category of categories) {
  const currentPath = category.slug ? `${directoryPath}${category.slug}/` : directoryPath;
  await renderCollectionPage({ title: category.title, description: category.description, currentPath, entries: photographers.filter(category.filter), categoryLabel: category.title });
}
for (const location of areaPages) {
  await renderCollectionPage({ title: `Headshot Photographers in ${location.name}`, description: location.description, currentPath: location.path, entries: location.providers, categoryLabel: `${location.name} headshot photographers` });
}

for (const provider of photographers) {
  const urlPath = providerPath(provider);
  const title = `${provider.name} — Headshot Photographer in ${provider.city} | Headshot Scout`;
  const description = `${provider.name}: ${provider.subtitle}. Located in ${photographerLocation(provider.neighborhood, provider.city)}. ${provider.description}`;
  const target = path.join(dist, urlPath.replace(/^\//, ''), 'index.html');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, documentHtml({ title, description, canonical: absolute(urlPath), body: providerBody(provider), indexable: directoryProfileIndexable(provider), schemas: [profileSchema(provider), makeCrumbs(provider.name, urlPath)] }));
  if (directoryProfileIndexable(provider)) allPages.push(urlPath);
}

const rootTitle = `${HOME_TITLE} | Headshot Scout`;
const rootDescription = HOME_DESCRIPTION;
for (const page of editorialPages(photographers)) {
  const target = path.join(dist, page.path.slice(1), 'index.html');
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, documentHtml({ ...page, title: page.title + ' | Headshot Scout', canonical: absolute(page.path), schemas: [breadcrumbSchema([{ name: 'Home', path: '/' }, { name: page.title, path: page.path }])] }));
  allPages.push(page.path);
}

const rootLinks = photographers.slice(0, pageSize).map(provider => `<li><a href="${providerPath(provider)}">${esc(provider.name)}</a> &middot; ${esc(photographerLocation(provider.neighborhood, provider.city))} &middot; ${esc(provider.specialties.slice(0, 3).join(', '))} &middot; ${esc(startingPriceText(provider))}</li>`).join("");
const rootSeo = `<section class="seo-shell seo-main" aria-label="Headshot Scout directory search results" data-prerender-home><h1>${HOME_HEADING}</h1><p>${esc(rootDescription)}</p><p><a href="${directoryPath}">Browse the full NYC-area photographer directory</a></p><form action="/" method="get" role="search"><label for="home-search">Search photographers</label> <input id="home-search" name="q" type="search" placeholder="Name, specialty, or neighborhood"> <button type="submit">Search</button></form><nav class="seo-links" aria-label="Browse by specialty">${SPECIALTY_LINKS.map(([label, slug]) => `<a href="${directoryPath}${slug}/">${label}</a>`).join('')}</nav><h2>Compare headshot photographers</h2><ul>${rootLinks}</ul><p><a href="${directoryPath}page/2/">Explore more photographers on page 2</a></p>${collectionLinks}<p>${resourceLinks}</p><p>${trustLinks}</p></section>`;
let rootHtml = builtIndex;
rootHtml = rootHtml.replace(/<title>[^<]*<\/title>/i, `<title>${esc(rootTitle)}</title>`);
const upsertMeta = (html, attribute, key, value) => {
  const escaped = esc(value);
  const tag = attribute === 'name' ? `<meta name="${key}" content="${escaped}">` : `<meta property="${key}" content="${escaped}">`;
  const pattern = attribute === 'name' ? new RegExp(`<meta\\s+name=["']${key}["'][^>]*>`, 'i') : new RegExp(`<meta\\s+property=["']${key}["'][^>]*>`, 'i');
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace('</head>', `  ${tag}\n  </head>`);
};
for (const [attribute, key, value] of [
  ['name', 'description', rootDescription], ['name', 'robots', 'index,follow,max-image-preview:large'],
  ['property', 'og:title', rootTitle], ['property', 'og:description', rootDescription], ['property', 'og:url', absolute('/')],
  ['name', 'twitter:title', rootTitle], ['name', 'twitter:description', rootDescription],
  ...shareImageMetadata(siteUrl),
]) rootHtml = upsertMeta(rootHtml, attribute, key, value);
if (!/<link\s+rel=["']canonical["']/i.test(rootHtml)) rootHtml = rootHtml.replace('</head>', `  <link rel="canonical" href="${absolute('/')}">\n  </head>`);
else rootHtml = rootHtml.replace(/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${absolute('/')}">`);
rootHtml = rootHtml.replace(/<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');
const rootOrganization = { '@context': 'https://schema.org', '@type': 'Organization', '@id': absolute('/#organization'), name: 'Headshot Scout', url: absolute('/'), logo: absolute('/favicon.svg') };
const rootSchema = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': absolute('/#website'), name: 'Headshot Scout', alternateName: 'HeadshotScout', url: absolute('/'), description: rootDescription, publisher: { '@id': absolute('/#organization') } };
rootHtml = rootHtml.replace('</head>', `${staticStyle}
${schemaScript(rootOrganization)}\n${schemaScript(rootSchema)}\n  </head>`);
rootHtml = rootHtml.replace(/<div\s+id=["']root["']\s*>[\s\S]*?<\/div>/i, `<div id="root">${rootSeo}</div>`);
await writeFile(path.join(dist, 'index.html'), rootHtml);

const notFoundBody = `<nav class="seo-breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <span>Page not found</span></nav><h1>We couldn’t find that page.</h1><p class="seo-intro">Search the NYC-area headshot photographer directory or browse all listings.</p><form action="/" method="get" role="search"><label for="not-found-search">Search photographers</label><p><input id="not-found-search" name="q" type="search" required placeholder="Name, neighborhood, or specialty"><button type="submit">Search directory</button></p></form><p><a href="${directoryPath}">Browse all headshot photographers</a></p>`;
let notFoundHtml = documentHtml({ title: 'Page Not Found | Headshot Scout', description: 'The page could not be found. Search the NYC-area headshot photographer directory.', canonical: absolute('/'), body: notFoundBody, schemas: [] });
notFoundHtml = notFoundHtml.replace(/<meta name="robots" content="[^"]*">/, '<meta name="robots" content="noindex,follow">').replace(/<link rel="canonical" href="[^"]*">/, '');
await writeFile(path.join(dist, '404.html'), notFoundHtml);

const sitemapPaths = ['/', ...allPages];
const uniquePaths = [...new Set(sitemapPaths)];
const sitemapChunkSize = 45000;
const sitemapChunks = Array.from({ length: Math.ceil(uniquePaths.length / sitemapChunkSize) }, (_, index) => uniquePaths.slice(index * sitemapChunkSize, (index + 1) * sitemapChunkSize));
const sitemapXml = urls => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url => `  <url><loc>${esc(absolute(url))}</loc></url>`).join('\n')}\n</urlset>\n`;
let sitemapLocation = '/sitemap.xml';
if (sitemapChunks.length <= 1) {
  await writeFile(path.join(dist, 'sitemap.xml'), sitemapXml(sitemapChunks[0] || []));
} else {
  sitemapLocation = '/sitemap-index.xml';
  const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapChunks.map((_, index) => `  <sitemap><loc>${esc(absolute(`/sitemap-${index + 1}.xml`))}</loc></sitemap>`).join('\n')}\n</sitemapindex>\n`;
  await writeFile(path.join(dist, 'sitemap-index.xml'), sitemapIndex);
  await Promise.all(sitemapChunks.map((urls, index) => writeFile(path.join(dist, `sitemap-${index + 1}.xml`), sitemapXml(urls))));
}
const robotsPath = path.join(dist, 'robots.txt');
const robots = (await readFile(robotsPath, 'utf8').catch(() => 'User-agent: *\nAllow: /\n')).replace(/\n?Sitemap:\s*[^\r\n]+/gi, '').trim();
await writeFile(robotsPath, `${robots}\nSitemap: ${absolute(sitemapLocation)}\n`);
console.log(`Prerendered ${photographers.length} photographer profiles and ${uniquePaths.length} indexable sitemap URLs.`);
