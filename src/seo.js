export const SITE_ORIGIN = 'https://headshotscout.com';
export const DIRECTORY_PATH = '/new-york/headshot-photographers/';
export const SHARE_IMAGE = '/headshot-scout-share.png';
export const HOME_TITLE = 'NYC Headshot Photographers: Compare Prices & Packages';
export const HOME_HEADING = 'Find your NYC headshot photographer.';
export const HOME_DESCRIPTION = 'Compare NYC headshot photographers for acting, LinkedIn, corporate teams, and personal branding. Browse neighborhoods, published prices, and packages.';
export const SPECIALTY_LINKS = [
  ['Actors', 'actor-headshots'],
  ['Business & LinkedIn', 'business-headshots'],
  ['Corporate teams', 'team-headshots'],
  ['Personal branding', 'personal-branding'],
];

export function photographerLocation(neighborhood, city) {
  const parts = [neighborhood, city].map(value => value?.trim()).filter(Boolean);
  return parts.filter((value, index) => index === 0 ||
    !parts[0].split(',').some(part => part.trim().toLowerCase() === value.toLowerCase())).join(', ');
}

export function photographerInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export function photographerProfilePath(photographer) {
  return `${DIRECTORY_PATH}${encodeURIComponent(photographer.slug || photographer.id)}/`;
}

export function directoryProfileIndexable(profile) {
  if (profile.sourceUnavailable) return false;
  let host;
  try { host = new URL(profile.source).hostname.replace(/^www\./, ''); } catch { return false; }
  if (['photographer.org', 'bwayheadshots.com'].includes(host) || profile.name === 'New York Headshots · Brian Keith') return false;
  if (profile.pricingResearch?.sourceUrl && profile.pricingResearch.verifiedAt) return true;
  if (profile.packages?.some(pkg => pkg.price > 0 && (pkg.editedImages > 0 || pkg.sourceUrl))) return true;
  const description = (profile.description || '').trim();
  return description.length >= 115 && !/listed (?:by|in)|directory.reported|described by directory/i.test(description);
}

export function shareImageMetadata(origin) {
  return [
    ['property', 'og:image', origin + SHARE_IMAGE],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', 'Headshot Scout, NYC headshot photographer directory'],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:image', origin + SHARE_IMAGE],
  ];
}

export function socialMetadata(title, description, canonical) {
  const tags = [
    ['property', 'og:site_name', 'Headshot Scout'],
    ['property', 'og:type', 'website'],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:url', canonical],
    ['name', 'twitter:title', title],
    ['name', 'twitter:description', description],
    ...shareImageMetadata(new URL(canonical).origin),
  ];
  return tags.map(([attribute, key, value]) => `<meta ${attribute}="${key}" content="${escapeHtml(value)}">`).join('');
}
