import { websiteHost } from './directory-utils.js';
import { previewUrl } from './website-preview-url.js';

export function auditListings(providers, evidence, now = Date.now()) {
  const hosts = Map.groupBy(providers, provider => websiteHost(provider.source));
  const priceAges = new Map();
  for (const provider of providers) {
    if (provider.pricingResearch?.verifiedAt) priceAges.set(websiteHost(provider.source), provider.pricingResearch.verifiedAt);
  }
  for (const row of evidence) {
    if (row.research_kind === 'pricing' && row.entity_key === 'starting-price' && row.metric_key === 'price') {
      if (row.status === 'verified') priceAges.set(row.website_host, row.verified_at);
      else priceAges.delete(row.website_host);
    }
  }
  return {
    duplicateHosts: [...hosts].filter(([host, rows]) => host && rows.length > 1)
      .map(([host, rows]) => ({ host, profiles: rows.map(row => row.slug || row.id) })),
    incomplete: providers.filter(profile => !profile.name || !profile.neighborhood || !profile.description || !profile.specialties?.length ||
      !previewUrl(profile.source)).map(profile => profile.slug || profile.id),
    undatedPrices: providers.filter(profile => profile.startingPrice != null && !priceAges.has(websiteHost(profile.source))).map(profile => profile.slug || profile.id),
    stalePrices: [...priceAges].filter(([, date]) => !Number.isFinite(Date.parse(date)) || now - Date.parse(date) > 120 * 86400000),
  };
}

export async function checkSource(source, fetchPage = fetch) {
  const signal = AbortSignal.timeout(7000);
  let url = previewUrl(source);
  try {
    for (let hop = 0; url && hop < 5; hop++) {
      const response = await fetchPage(url, { method: 'GET', redirect: 'manual', signal });
      await response.body?.cancel();
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        url = previewUrl(response.headers.get('Location'), url);
      } else {
        return { source, status: response.status, finalUrl: url };
      }
    }
    return { source, status: 'invalid redirect or URL' };
  } catch {
    return { source, status: 'unreachable from checker' };
  }
}
