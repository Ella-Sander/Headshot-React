import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  directoryCount,
  listingImageSource,
  matchesPhotographerFilters,
  mergePhotographerUpdate,
  nextSlideIndex,
  buildResearchIndex,
  comparePhotographerPopularity,
  hasVerifiedPopularityEvidence,
  hasVerifiedReviewEvidence,
  popularityScore,
  splitDirectoryResults,
  verifiedPopularityEvidence,
  websiteHost,
} from '../src/directory-utils.js';
import { photographers } from '../src/data/photographers.js';

test('listing images fall back through portfolio photos, website preview and logo', () => {
  const profile = {
    portfolioImages: [{ url: '/first' }, { url: '/second' }],
    websitePreviewUrl: '/preview',
    logoUrl: '/logo',
  };
  const failed = new Set();
  for (const url of ['/first', '/second', '/preview', '/logo']) {
    assert.equal(listingImageSource(profile, failed), url);
    failed.add(url);
  }
  assert.equal(listingImageSource(profile, failed), undefined);
});

test('first directory page skips missing and failed images without losing later results', () => {
  const missing = { id: 'missing' };
  const fallback = { id: 'fallback', websitePreviewUrl: '/broken-preview', logoUrl: '/logo' };
  const failed = { id: 'failed', logoUrl: '/broken-logo' };
  const preview = { id: 'preview', websitePreviewUrl: '/preview' };
  const overflow = { id: 'overflow', logoUrl: '/another-logo' };
  const results = [missing, fallback, failed, preview, overflow];
  const failedImages = new Set(['/broken-preview', '/broken-logo']);
  assert.deepEqual(splitDirectoryResults(results, 2, failedImages), {
    firstPage: [fallback, preview], remaining: [missing, failed, overflow],
  });
  failedImages.add('/logo');
  assert.deepEqual(splitDirectoryResults(results, 24, failedImages), {
    firstPage: [preview, overflow], remaining: [missing, fallback, failed],
  });
  assert.deepEqual(splitDirectoryResults([missing], 24, failedImages), {
    firstPage: [], remaining: [missing],
  });
});

const clearFilters = {
  search: '', areas: [], specialties: [], settings: [], packageTypes: [],
  minimumPrice: null, maximumPrice: null, minimumImages: 0, retouchedOnly: false,
  savedOnly: false, favorites: [],
};
const verifiedMetric = value => ({ value, status: 'verified' });

test('directory counter always reflects its current source list', () => {
  assert.equal(directoryCount([]), 0);
  assert.equal(directoryCount([{ id: 'a' }, { id: 'b' }, { id: 'c' }]), 3);
  assert.equal(directoryCount(null), 0);
});

test('directory filters match specialty and package type independently', () => {
  const actor = {
    id: 'actor', name: 'Studio A', city: 'New York', neighborhood: 'Astoria', specialties: ['Actor'],
    settings: ['Studio'], packages: [{ kinds: ['LinkedIn'], price: 250, editedImages: 2 }],
  };
  assert.equal(matchesPhotographerFilters(actor, { ...clearFilters, specialties: ['Actor'] }), true);
  assert.equal(matchesPhotographerFilters(actor, { ...clearFilters, specialties: ['LinkedIn'] }), false);
  assert.equal(matchesPhotographerFilters(actor, { ...clearFilters, packageTypes: ['LinkedIn'] }), true);
  assert.equal(matchesPhotographerFilters(actor, { ...clearFilters, packageTypes: ['Actor'] }), false);
  assert.equal(matchesPhotographerFilters(actor, { ...clearFilters, minimumPrice: 300 }), false);
  assert.equal(matchesPhotographerFilters(actor, { ...clearFilters, minimumImages: 3 }), false);
});

test('review ranking favors substantial history over a small perfect rating sample', () => {
  const fewReviews = { research: { popularity: { google: { review_count: verifiedMetric(5), rating: verifiedMetric(5) } } } };
  const manyReviews = { research: { popularity: { google: { review_count: verifiedMetric(300), rating: verifiedMetric(4.7) } } } };
  assert.ok(popularityScore(manyReviews) > popularityScore(fewReviews));
  assert.equal(popularityScore({}), null);
});

test('review volume dominates capped social and engagement signals', () => {
  const socialOnly = { research: { popularity: { facebook: { followers: verifiedMetric(1_000_000) } } } };
  const pressOnly = { research: { popularity: { press: { credible_mentions: verifiedMetric(10) } } } };
  const smallReviewHistory = { research: { popularity: { google: { review_count: verifiedMetric(3) } } } };
  assert.ok(popularityScore(socialOnly) < popularityScore(smallReviewHistory));
  assert.equal(hasVerifiedPopularityEvidence(socialOnly), true);
  assert.equal(popularityScore(pressOnly), null);
  const atCap = { research: { popularity: { google: { review_count: verifiedMetric(250) } } } };
  const aboveCap = { research: { popularity: { google: { review_count: verifiedMetric(500) } } } };
  assert.equal(popularityScore(atCap), popularityScore(aboveCap));
  assert.ok(popularityScore(atCap) < 70);
});

test('verified popularity evidence exposes its source and ignores unverified signals', () => {
  const photographer = {
    research: { popularity: {
      google: {
        review_count: { ...verifiedMetric(575), sourceUrl: 'https://maps.google.com/example', verifiedAt: '2026-11-08' },
        rating: verifiedMetric(5),
      },
      facebook: {
        followers: { ...verifiedMetric(1571), sourceUrl: 'https://facebook.com/example', verifiedAt: '2026-11-07' },
        talking_about_this: verifiedMetric(84),
      },
      instagram: { followers: { value: 1_000_000, status: 'unverified' } },
    } },
  };
  const evidence = verifiedPopularityEvidence(photographer);
  assert.equal(evidence.length, 2);
  assert.equal(evidence[0].source, 'google');
  assert.equal(evidence[0].metrics.review_count, 575);
  assert.equal(evidence[0].sourceUrl, 'https://maps.google.com/example');
  assert.equal(evidence[1].metrics.followers, 1571);
  assert.ok(popularityScore(photographer) > popularityScore({
    research: { popularity: { google: { review_count: verifiedMetric(125), rating: verifiedMetric(5) } } },
  }));
  assert.equal(hasVerifiedReviewEvidence(photographer), true);
});

test('research evidence is indexed by host and non-verified metrics do not add ranking points', () => {
  const index = buildResearchIndex([
    { website_host: 'studio.example', research_kind: 'popularity', entity_key: 'google', metric_key: 'review_count', metric_value: '250', source_url: 'https://reviews.example/studio', verified_at: '2026-11-07', status: 'verified' },
    { website_host: 'studio.example', research_kind: 'popularity', entity_key: 'yelp', metric_key: 'review_count', metric_value: null, source_url: 'https://yelp.example/studio', verified_at: '2026-11-07', status: 'unavailable' },
    { website_host: 'turi.example', research_kind: 'popularity', entity_key: 'google', metric_key: 'reported_review_count', metric_value: '160+', source_url: 'https://turi.example/', verified_at: '2026-11-08', status: 'unverified' },
  ]);
  assert.equal(index['studio.example'].popularity.google.review_count.value, 250);
  assert.equal(index['studio.example'].popularity.google.review_count.sourceUrl, 'https://reviews.example/studio');
  assert.equal(popularityScore({ research: index['studio.example'] }) > 0, true);
  assert.equal(popularityScore({ research: { popularity: { yelp: index['studio.example'].popularity.yelp } } }), null);
  assert.equal(popularityScore({ research: index['turi.example'] }), null);
});

test('recommended ranking puts verified review evidence first and sorts unranked profiles by name', () => {
  const richer = { id: 'b', name: 'Alpha Studio', research: { popularity: { press: { credible_mentions: verifiedMetric(10) } } } };
  const poorer = { id: 'a', name: 'Alpha Studio' };
  const later = { id: 'z', name: 'Zulu Studio' };
  const reviewed = { id: 'reviewed', name: 'Zulu Studio', research: { popularity: { google: { review_count: verifiedMetric(5) } } } };
  assert.deepEqual([poorer, later, richer, reviewed].sort(comparePhotographerPopularity), [reviewed, poorer, richer, later]);
});

test('verified review evidence requires an attributable positive verified review count', () => {
  assert.equal(hasVerifiedReviewEvidence({ research: { popularity: { facebook: { followers: verifiedMetric(10000) } } } }), false);
  assert.equal(hasVerifiedReviewEvidence({ research: { popularity: { google: { review_count: verifiedMetric(0), rating: verifiedMetric(5) } } } }), false);
  assert.equal(hasVerifiedReviewEvidence({ popularity: { google: { review_count: 12 } } }), false);
  assert.equal(hasVerifiedReviewEvidence({
    research: { popularity: { google: { review_count: { value: '12', status: 'unverified' } } } },
  }), false);
  assert.equal(hasVerifiedReviewEvidence({
    research: { popularity: { google: { review_count: verifiedMetric(12) } } },
  }), true);
});

test('approved duplicate updates fill missing fields without replacing existing details', () => {
  const current = {
    source: 'https://www.studio.example/about', instagramUrl: 'https://instagram.com/original/', settings: ['Studio'],
    specialties: ['Actor'], packages: [{ kinds: ['LinkedIn'], editedImages: 3 }], includesRetouched: true,
    portfolioImages: [{ id: 1, url: '/one' }],
  };
  const merged = mergePhotographerUpdate(current, {
    instagramUrl: 'https://instagram.com/new/', settings: ['On-location'], packageTypes: ['Corporate'],
    includesRetouched: false, portfolioImages: [{ id: 1, url: '/one' }, { id: 2, url: '/two' }],
  });
  assert.equal(merged.instagramUrl, current.instagramUrl);
  assert.deepEqual(merged.settings, current.settings);
  assert.deepEqual(merged.specialties, ['Actor']);
  assert.deepEqual(merged.packages[0].kinds, ['LinkedIn', 'Corporate']);
  assert.equal(merged.includesRetouched, true);
  assert.deepEqual(merged.portfolioImages.map(image => image.id), [1, 2]);
  assert.equal(websiteHost(current.source), 'studio.example');
});

test('an edited-image count alone does not imply retouching is included', () => {
  const photographer = { id: 'studio', packages: [{ editedImages: 3, price: 250 }] };
  assert.equal(mergePhotographerUpdate(photographer, {}).includesRetouched, null);
  assert.equal(matchesPhotographerFilters(photographer, { ...clearFilters, retouchedOnly: true }), false);
});

test('Yellowbelly uses its verified regular NYC starting price and preserves package caveats', () => {
  const yellowbelly = photographers.find(photographer => photographer.id === 'yellowbelly-photo');
  assert.ok(yellowbelly);
  assert.equal(yellowbelly.startingPrice, 495);
  assert.equal(yellowbelly.startingPriceCurrency, 'USD');
  assert.equal(yellowbelly.city, 'New York');
  assert.equal(yellowbelly.featuredPackage.name, 'The Reel');
  assert.equal(yellowbelly.packages[0].summary.includes('Student rate: $470'), true);
  assert.equal(yellowbelly.packages[0].editedImages, null);
  assert.equal(yellowbelly.packages[1].editedImages, 3);
  assert.equal(yellowbelly.packages[1].includesRetouched, null);
  assert.equal(yellowbelly.pricingResearch.verifiedAt, '2026-11-07');
});

test('quick official pricing checks add only verified starting prices and preserve exclusions', () => {
  const byId = Object.fromEntries(photographers.map(photographer => [photographer.id, photographer]));
  assert.equal(byId['david-pexton'].startingPrice, 595);
  assert.equal(byId['david-pexton'].featuredPackage.editedImages, 2);
  assert.equal(byId['steven-rosen'].startingPrice, 200);
  assert.equal(byId['steven-rosen'].featuredPackage.name, 'LinkedIn Headshots');
  assert.equal(byId['nyh-headshots'].startingPrice, 350);
  assert.equal(byId['nyh-headshots'].featuredPackage.includesRetouched, false);
  assert.equal(byId['coleman-photographix'].startingPrice, 275);
  assert.equal(byId['coleman-photographix'].featuredPackage.name, 'Emergency');
  assert.equal(byId['coleman-photographix'].packages.find(pkg => pkg.name === 'Half').editedImages, 3);
  for (const id of ['david-pexton', 'steven-rosen', 'nyh-headshots', 'coleman-photographix']) {
    assert.equal(byId[id].pricingResearch.verifiedAt, '2026-11-07');
    assert.ok(byId[id].pricingResearch.sourceUrl);
  }
});

test('shallow pricing checks distinguish generally available rates from limited student rates', () => {
  const byId = Object.fromEntries(photographers.map(photographer => [photographer.id, photographer]));
  assert.equal(byId['headshots-by-scott'].startingPrice, 99);
  assert.equal(byId['headshots-by-scott'].featuredPackage.name, 'Bronze');
  assert.equal(byId['headshots-by-scott'].featuredPackage.editedImages, 1);
  assert.equal(byId['lindsay-van-norman'].startingPrice, 550);
  assert.equal(byId['lindsay-van-norman'].featuredPackage.editedImages, 1);
  assert.equal(byId['james-hollywood'].startingPrice, null);
  assert.equal(byId['headshots-by-scott'].pricingResearch.verifiedAt, '2026-11-07');
  assert.equal(byId['lindsay-van-norman'].pricingResearch.verifiedAt, '2026-11-07');
});

test('final shallow pricing batch preserves exact starting rates and retouching caveats', () => {
  const byId = Object.fromEntries(photographers.map(photographer => [photographer.id, photographer]));
  assert.equal(byId['picme-headshots'].startingPrice, 275);
  assert.equal(byId['mozian-media'].startingPrice, 200);
  assert.equal(byId['mozian-media'].featuredPackage.editedImages, 1);
  assert.equal(byId['xanthe-elbrick'].startingPrice, 1695);
  assert.equal(byId['xanthe-elbrick'].featuredPackage.includesRetouched, false);
  for (const id of ['picme-headshots', 'xanthe-elbrick']) {
    assert.equal(byId[id].pricingResearch.verifiedAt, '2026-11-08');
    assert.ok(byId[id].pricingResearch.sourceUrl);
  }
});

test('verified duplicate updates replace changed listing details and keep the gallery', () => {
  const current = {
    name: 'Old Studio', subtitle: 'Actor headshots', neighborhood: 'Astoria', startingPrice: 250,
    description: 'Actor photography', specialties: ['Actor'], instagramUrl: 'https://instagram.com/old/',
    settings: ['Studio'], packages: [{ kinds: ['Actor'], editedImages: 2 }], packageTypes: ['Actor'],
    includesRetouched: true, portfolioImages: [{ id: 1, url: '/old-photo' }],
  };
  const updated = mergePhotographerUpdate(current, {
    replaceExisting: true, name: 'New Studio', area: 'Brooklyn', price: 500,
    description: 'Corporate photography', specialties: ['Corporate'],
    instagramUrl: 'https://instagram.com/new/', settings: ['On-location'],
    packageTypes: ['Corporate'], includesRetouched: false,
    portfolioImages: [{ id: 2, url: '/new-photo' }],
  });
  assert.equal(updated.name, 'New Studio');
  assert.equal(updated.neighborhood, 'Brooklyn');
  assert.equal(updated.startingPrice, 500);
  assert.equal(updated.description, 'Corporate photography');
  assert.deepEqual(updated.specialties, ['Corporate']);
  assert.equal(updated.instagramUrl, 'https://instagram.com/new/');
  assert.deepEqual(updated.settings, ['On-location']);
  assert.deepEqual(updated.packageTypes, ['Corporate']);
  assert.equal(updated.includesRetouched, false);
  assert.deepEqual(updated.portfolioImages.map(image => image.id), [1, 2]);
});

test('slideshow navigation wraps in both directions and handles an empty gallery', () => {
  assert.equal(nextSlideIndex(0, 3, -1), 2);
  assert.equal(nextSlideIndex(2, 3), 0);
  assert.equal(nextSlideIndex(0, 0), 0);
});

test('first page favors working previews over logos and keeps every result', () => {
  const logo = { logoUrl: '/logo' };
  const photo = { websitePreviewUrl: '/preview' };
  assert.deepEqual(splitDirectoryResults([logo, photo], 1, new Set()), { firstPage: [photo], remaining: [logo] });
  assert.deepEqual(splitDirectoryResults([logo, photo], 1, new Set(['/preview'])), { firstPage: [logo], remaining: [photo] });
});
