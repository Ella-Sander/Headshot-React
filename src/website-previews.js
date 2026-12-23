import { photographers } from './data/photographers.js';
import { previewUrl } from './website-preview-url.js';

const MAX_HTML_BYTES = 256 * 1024;
const BATCH_SIZE = 8;
const MAX_ATTEMPTS = 3;
const URL_ENTITIES = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };

function decodeAttribute(value) {
  return value?.replace(/&(#x[0-9a-f]+|#[0-9]+|amp|quot|apos|lt|gt);/gi, (entity, reference) => {
    const code = reference.toLowerCase();
    if (code[0] !== '#') return URL_ENTITIES[code];
    const point = code[1] === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}

export async function discoverWebsitePreview(website, fetchPage = fetch) {
  let pageUrl = previewUrl(website);
  const signal = AbortSignal.timeout(8000);
  for (let hop = 0; pageUrl && hop < 4; hop++) {
    const page = new URL(pageUrl);
    if (/(?:^|\.)(?:headshotscout\.com|workers\.dev)$/.test(page.hostname)) return null;
    const response = await fetchPage(pageUrl, {
      redirect: 'manual', signal, headers: { Accept: 'text/html,application/xhtml+xml' },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      pageUrl = previewUrl(response.headers.get('location'), pageUrl);
      continue;
    }
    if (!response.ok || !/^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(response.headers.get('content-type') || '') || !response.body) {
      await response.body?.cancel();
      if (response.status === 429 || response.status >= 500) throw new Error('Preview website temporarily unavailable');
      return null;
    }
    const images = new Map();
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let html = '';
    let remaining = MAX_HTML_BYTES;
    try {
      while (remaining > 0 && !/<\/head\s*>/i.test(html)) {
        const { done, value } = await reader.read();
        if (done) break;
        html += decoder.decode(value.subarray(0, remaining), { stream: true });
        remaining -= value.length;
      }
    } finally {
      await reader.cancel();
    }
    const parsed = new HTMLRewriter().on('meta', {
      element(meta) {
        const key = (meta.getAttribute('property') || meta.getAttribute('name') || '').trim().toLowerCase();
        if (!['og:image', 'twitter:image'].includes(key) || images.has(key)) return;
        const image = previewUrl(decodeAttribute(meta.getAttribute('content')), pageUrl);
        if (image && image.startsWith('https:')) images.set(key, image);
        else if (image) {
          const secure = new URL(image);
          secure.protocol = 'https:';
          images.set(key, secure.href);
        }
      },
    }).transform(new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    await parsed.arrayBuffer();
    return images.get('og:image') || images.get('twitter:image') || null;
  }
  return null;
}

export async function refreshWebsitePreviews(db, now = Date.now(), discover = discoverWebsitePreview) {
  const [published, cache] = await Promise.all([
    db.prepare(`SELECT website FROM profile_submissions
      WHERE approval_status = 'APPROVED' AND publication_status = 'PUBLISHED' AND slug IS NOT NULL`).all(),
    db.prepare('SELECT website_url, checked_at, retry_after FROM website_previews').all(),
  ]);
  const candidates = new Set(published.results.map(row => previewUrl(row.website)));
  for (const listing of photographers) {
    const source = listing.previewSource || listing.source;
    const host = new URL(source).hostname.replace(/^www\./, '');
    if (['photographer.org', 'bwayheadshots.com'].includes(host)) continue;
    candidates.add(previewUrl(source));
  }
  candidates.delete(null);
  const cached = new Map(cache.results.map(row => [row.website_url, row]));
  const pending = [...candidates].filter(url => {
    const row = cached.get(url);
    return !row || (row.checked_at === null && row.retry_after <= now);
  }).slice(0, BATCH_SIZE);

  // Claim each URL atomically so overlapping runs can resume an expired lease.
  const lease = now + 120_000;
  for (const website of pending) {
    const claim = await db.prepare(`INSERT INTO website_previews (website_url, retry_after) VALUES (?, ?)
      ON CONFLICT(website_url) DO UPDATE SET retry_after = excluded.retry_after
      WHERE checked_at IS NULL AND retry_after <= ? RETURNING attempts`).bind(website, lease, now).first();
    if (!claim) continue;
    let image = null;
    let retry = false;
    try {
      image = await discover(website);
    } catch {
      retry = claim.attempts + 1 < MAX_ATTEMPTS;
    }
    await db.prepare(`UPDATE website_previews SET image_url = ?, checked_at = ?, retry_after = ?, attempts = attempts + 1
      WHERE website_url = ? AND retry_after = ? AND checked_at IS NULL`)
      .bind(image, retry ? null : now, retry ? now + 120_000 : 0, website, lease).run();
  }
  return { candidates: candidates.size, selected: pending.length };
}
