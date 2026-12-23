export function websiteHost(value) {
  try { return new URL(value).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
}

export function directoryCount(photographers) {
  return Array.isArray(photographers) ? photographers.length : 0;
}

export function mergePhotographerUpdate(photographer, update) {
  if (!update) return photographer;
  const addedTypes = (update.packageTypes || []).filter(Boolean);
  const replaceExisting = update.replaceExisting === true;
  const packages = (photographer.packages || []).map((pkg, index) => index === 0 && addedTypes.length
    ? { ...pkg, kinds: replaceExisting ? addedTypes : [...new Set([...(pkg.kinds || []), ...addedTypes])] }
    : pkg);
  const existingTypes = photographer.packageTypes?.length
    ? photographer.packageTypes
    : (photographer.packages || []).flatMap(pkg => pkg.kinds || []);
  return {
    ...photographer,
    name: replaceExisting && update.name ? update.name : photographer.name,
    subtitle: replaceExisting && update.specialties?.length ? update.specialties.slice(0, 3).join(' · ') : photographer.subtitle,
    neighborhood: replaceExisting && update.area ? update.area : photographer.neighborhood,
    startingPrice: replaceExisting && update.price != null ? update.price : photographer.startingPrice,
    description: replaceExisting && update.description ? update.description : photographer.description,
    specialties: replaceExisting && update.specialties?.length ? update.specialties : photographer.specialties,
    instagramUrl: replaceExisting && update.instagramUrl ? update.instagramUrl : photographer.instagramUrl || update.instagramUrl || null,
    settings: replaceExisting && update.settings?.length ? update.settings : photographer.settings?.length ? photographer.settings : update.settings || [],
    packages,
    packageTypes: replaceExisting && addedTypes.length ? addedTypes : [...new Set([...existingTypes, ...addedTypes])],
    includesRetouched: replaceExisting && update.includesRetouched != null ? update.includesRetouched : photographer.includesRetouched ?? update.includesRetouched ?? null,
    portfolioImages: [...(photographer.portfolioImages || []), ...(update.portfolioImages || [])]
      .filter((image, index, all) => all.findIndex(candidate => candidate.id === image.id) === index),
  };
}

function researchValue(value) {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
}

export function buildResearchIndex(rows) {
  const index = Object.create(null);
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row?.website_host || !['pricing', 'popularity'].includes(row.research_kind) ||
      !row.entity_key || !row.metric_key) continue;
    const profile = index[row.website_host] || (index[row.website_host] = { pricing: Object.create(null), popularity: Object.create(null) });
    const entity = profile[row.research_kind][row.entity_key] ||
      (profile[row.research_kind][row.entity_key] = Object.create(null));
    entity[row.metric_key] = {
      value: researchValue(row.metric_value),
      sourceUrl: row.source_url || null,
      verifiedAt: row.verified_at,
      status: row.status,
      note: row.note || null,
    };
  }
  return index;
}

function metricValue(metrics, source, key) {
  const entry = metrics?.[source]?.[key];
  if (!entry || typeof entry !== 'object' || !Object.hasOwn(entry, 'value') || entry.status !== 'verified') return null;
  return entry.value;
}

function nonnegativeNumber(value) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function clamp(value, minimum = 0, maximum = 1) {
  return Math.min(maximum, Math.max(minimum, value));
}

const POPULARITY_WEIGHTS = {
  reviewVolume: 0.65,
  reviewRating: 0.2,
  socialAudience: 0.1,
  engagement: 0.05,
};

function verifiedReviewMetrics(photographer) {
  const metrics = photographer.research?.popularity || {};
  return ['google', 'yelp', 'facebook'].map(source => {
    const count = nonnegativeNumber(metricValue(metrics, source, 'review_count'));
    const rating = nonnegativeNumber(metricValue(metrics, source, 'rating'));
    return {
      count: count !== null && count > 0 ? count : null,
      rating: rating !== null && rating > 0 && rating <= 5 ? rating : null,
    };
  }).filter(source => source.count !== null);
}

export function verifiedPopularityEvidence(photographer) {
  const metrics = photographer.research?.popularity || {};
  const supportedMetrics = new Set(['review_count', 'rating', 'followers', 'talking_about_this', 'comments_30d']);
  return Object.entries(metrics).flatMap(([source, sourceMetrics]) => {
    const verifiedMetrics = Object.entries(sourceMetrics || {}).filter(([key, entry]) =>
      supportedMetrics.has(key) && entry?.status === 'verified' && entry.value != null &&
      nonnegativeNumber(entry.value) !== null);
    if (!verifiedMetrics.length) return [];
    const sourceEntry = verifiedMetrics[0][1];
    return [{
      source,
      sourceUrl: sourceEntry.sourceUrl || null,
      verifiedAt: sourceEntry.verifiedAt || null,
      metrics: Object.fromEntries(verifiedMetrics.map(([key, entry]) => [key, entry.value])),
    }];
  });
}

export function popularityScore(photographer) {
  const sources = verifiedReviewMetrics(photographer);
  const evidence = verifiedPopularityEvidence(photographer);

  const reviewCount = sources.reduce((sum, source) => sum + source.count, 0);
  const volumeScore = clamp(Math.log1p(reviewCount) / Math.log1p(250));
  const ratedSources = sources.filter(source => source.rating !== null);
  const ratedReviewCount = ratedSources.reduce((sum, source) => sum + source.count, 0);
  const ratingScore = ratedReviewCount
    ? ((ratedSources.reduce((sum, source) => sum + source.rating * source.count, 0) + 4.2 * 50) /
      (ratedReviewCount + 50)) / 5
    : 0;
  const audience = Math.max(0, ...evidence
    .filter(source => ['facebook', 'instagram', 'tiktok', 'youtube'].includes(source.source))
    .map(source => nonnegativeNumber(source.metrics.followers) || 0));
  const engagement = Math.max(0, ...evidence.map(source =>
    nonnegativeNumber(source.metrics.talking_about_this) ??
    nonnegativeNumber(source.metrics.comments_30d) ?? 0));
  const audienceScore = clamp(Math.log1p(audience) / Math.log1p(25_000));
  const engagementScore = clamp(Math.log1p(engagement) / Math.log1p(1_000));
  if (reviewCount === 0 && audience === 0 && engagement === 0) return null;
  const score =
    POPULARITY_WEIGHTS.reviewVolume * volumeScore +
    POPULARITY_WEIGHTS.reviewRating * ratingScore +
    POPULARITY_WEIGHTS.socialAudience * audienceScore +
    POPULARITY_WEIGHTS.engagement * engagementScore;
  return Math.round(score * 10000) / 100;
}

export function hasVerifiedReviewEvidence(photographer) {
  return verifiedReviewMetrics(photographer).length > 0;
}

export function hasVerifiedPopularityEvidence(photographer) {
  return popularityScore(photographer) !== null;
}

export function comparePhotographerPopularity(a, b) {
  const aScore = popularityScore(a);
  const bScore = popularityScore(b);
  if (aScore === null && bScore !== null) return 1;
  if (bScore === null && aScore !== null) return -1;
  if (aScore !== null && bScore !== null && aScore !== bScore) return bScore - aScore;
  const aName = String(a.name || '').normalize('NFKD').toLowerCase();
  const bName = String(b.name || '').normalize('NFKD').toLowerCase();
  if (aName !== bName) return aName < bName ? -1 : 1;
  const aId = String(a.id || '');
  const bId = String(b.id || '');
  return aId === bId ? 0 : aId < bId ? -1 : 1;
}

export function matchesPhotographerFilters(photographer, filters) {
  const searchable = [photographer.name, photographer.subtitle, photographer.city, photographer.neighborhood,
    photographer.description, ...(photographer.specialties || []), ...(photographer.settings || []),
    ...(photographer.packageTypes || []), ...(photographer.packages || []).flatMap(pkg => [pkg.name, pkg.summary, ...(pkg.kinds || [])])]
    .join(' ').toLowerCase();
  if (filters.search && !searchable.includes(filters.search.trim().toLowerCase())) return false;
  const selectedMatch = (selected, values) => !selected.length || selected.some(value => values.includes(value));
  if (!selectedMatch(filters.areas, [photographer.neighborhood, photographer.city])) return false;
  if (!selectedMatch(filters.specialties, photographer.specialties || [])) return false;
  if (!selectedMatch(filters.settings, photographer.settings || [])) return false;
  const matchingPackages = (photographer.packages || []).filter(pkg => {
    const availablePackageTypes = photographer.packageTypes?.length ? photographer.packageTypes : pkg.kinds || [];
    if (!selectedMatch(filters.packageTypes, availablePackageTypes)) return false;
    if (filters.minimumPrice != null && (pkg.price == null || pkg.price < filters.minimumPrice)) return false;
    if (filters.maximumPrice != null && (pkg.price == null || pkg.price > filters.maximumPrice)) return false;
    if ((pkg.editedImages || 0) < filters.minimumImages) return false;
    const includesRetouched = photographer.includesRetouched ?? pkg.includesRetouched ?? null;
    return !filters.retouchedOnly || includesRetouched === true;
  });
  return matchingPackages.length > 0 && (!filters.savedOnly || filters.favorites.includes(photographer.id));
}

export function recommendationScore(photographer, filters) {
  const contains = (items, selected) => selected.filter(value => items.includes(value)).length;
  const query = filters.search.trim().toLowerCase();
  let score = contains([photographer.neighborhood, photographer.city], filters.areas) * 5;
  score += contains(photographer.specialties || [], filters.specialties) * 8;
  score += contains(photographer.settings || [], filters.settings) * 4;
  score += contains(photographer.packageTypes?.length ? photographer.packageTypes : photographer.packages?.flatMap(pkg => pkg.kinds || []) || [], filters.packageTypes) * 5;
  if (query) {
    const name = photographer.name.toLowerCase();
    score += name === query ? 12 : name.includes(query) ? 8 :
      (photographer.specialties || []).some(item => item.toLowerCase().includes(query)) ? 5 : 2;
  }
  if (photographer.startingPrice != null) score += 2;
  score += Math.min(photographer.packages?.length || 0, 3);
  if ((photographer.packages || []).some(pkg => pkg.price != null && pkg.summary)) score += 2;
  return score;
}

export function nextSlideIndex(current, count, direction = 1) {
  return count > 0 ? (current + direction + count) % count : 0;
}

export function listingImageSource(photographer, failedImages) {
  return [...(photographer.portfolioImages || []).map(photo => photo.url), photographer.websitePreviewUrl, photographer.logoUrl]
    .find(url => url && !failedImages.has(url));
}

export function splitDirectoryResults(results, pageSize, failedImages) {
  const firstPage = [];
  const remaining = [];
  const photos = results.filter(profile => {
    const image = listingImageSource(profile, failedImages);
    return image && image !== profile.logoUrl;
  });
  const preferred = new Set(photos.slice(0, pageSize));
  let spare = pageSize - preferred.size;
  for (const photographer of results) {
    if (spare && !preferred.has(photographer) && listingImageSource(photographer, failedImages)) {
      preferred.add(photographer);
      spare--;
    }
  }
  for (const photographer of results) {
    const page = preferred.has(photographer) ? firstPage : remaining;
    page.push(photographer);
  }
  return { firstPage, remaining };
}
