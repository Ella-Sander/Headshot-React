import { refreshWebsitePreviews } from './website-previews.js';
import { BUSINESS_EMAIL, isReviewAuthorized, isReviewOrigin, issueApprovalTokens, reissueApprovalLinks, handleApprovalDecision, sendApprovalNotification, sendPhotographerConfirmation } from './approval-workflow.js';
import { reviewEditorPage } from './review-editor.js';
import { PRICE_REPORT_PATH, priceReport } from './pricing-report.js';
import { resourceLinks, trustLinks } from './editorial-pages.js';
import { auditListings, checkSource } from './listing-audit.js';
import { DIRECTORY_PATH, SITE_ORIGIN, photographerInitials, photographerLocation, photographerProfilePath, socialMetadata, directoryProfileIndexable } from './seo.js';
import { photographers } from './data/photographers.js';
import { websiteHost } from './directory-utils.js';

const MAX_LOGO_BYTES = 1_000_000;
const MAX_PORTFOLIO_PHOTOS = 3;
const MAX_SUBMISSION_MEDIA_BYTES = 4_000_000;
const IMAGE_TYPES = {
  'image/png': { extension: 'png', signature: bytes => bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte) },
  'image/jpeg': { extension: 'jpg', signature: bytes => bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 },
  'image/webp': { extension: 'webp', signature: bytes => bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP' },
};

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

function clean(value, maxLength) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLength) : '';
}

function parseLogo(logo) {
  if (logo == null) return { logo: null, error: null };
  if (!logo || typeof logo !== 'object' || Array.isArray(logo)) return { error: 'Please choose a PNG, JPG, or WebP logo under 1 MB.' };
  const type = IMAGE_TYPES[logo.contentType];
  const base64 = logo.data;
  if (!type || typeof base64 !== 'string' || base64.length === 0 || base64.length > Math.ceil(MAX_LOGO_BYTES / 3) * 4 || base64.length % 4 !== 0 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)) {
    return { error: 'Please choose a PNG, JPG, or WebP logo under 1 MB.' };
  }
  let binary;
  try { binary = atob(base64); } catch { return { error: 'The logo file could not be read. Please choose another image.' }; }
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  if (!bytes.length || bytes.length > MAX_LOGO_BYTES || !type.signature(bytes)) {
    return { error: 'The logo must be a valid PNG, JPG, or WebP image under 1 MB.' };
  }
  const requestedName = clean(logo.filename, 100).split(/[\\/]/).pop() || 'photographer-logo';
  const stem = requestedName.replace(/\.[^.]*$/, '').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80) || 'photographer-logo';
  return { logo: { base64, bytes, contentType: logo.contentType, filename: `${stem}.${type.extension}` }, error: null };
}

function parsePortfolioPhotos(value) {
  if (value == null) return { photos: [], error: null };
  if (!Array.isArray(value) || value.length > MAX_PORTFOLIO_PHOTOS) {
    return { error: `Please choose up to ${MAX_PORTFOLIO_PHOTOS} portfolio photos.` };
  }
  const photos = [];
  for (const file of value) {
    const parsed = parseLogo(file);
    if (parsed.error) return { error: 'Portfolio photos must be PNG, JPG, or WebP files under 1 MB each.' };
    photos.push(parsed.logo);
  }
  return { photos, error: null };
}

function normalizeInstagram(value) {
  const input = clean(value, 160);
  if (!input) return null;
  const candidate = /^https?:\/\//i.test(input) ? input : `https://www.instagram.com/${input.replace(/^@/, '')}/`;
  try {
    const url = new URL(candidate);
    const handle = url.pathname.split('/').filter(Boolean)[0] || '';
    if (!['instagram.com', 'www.instagram.com'].includes(url.hostname.toLowerCase()) ||
      !/^[A-Za-z0-9._]{1,30}$/.test(handle) || url.search || url.hash) return null;
    return `https://www.instagram.com/${handle}/`;
  } catch { return null; }
}

function siteHost(value) {
  try { return new URL(value).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
}

async function submitProfile(request, env) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return json({ error: 'Invalid request.' }, 415);
  if (!env.SUBMISSIONS_DB) return json({ error: 'Submissions are temporarily unavailable. Please contact us directly.' }, 503);

  let input;
  try {
    const raw = await request.text();
    if (raw.length > 5_800_000) return json({ error: 'Submission is too large. Use up to three portfolio photos under 1 MB each.' }, 413);
    input = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid submission.' }, 400);
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return json({ error: 'Invalid submission.' }, 400);
  const parsedLogo = parseLogo(input.logo);
  if (parsedLogo.error) return json({ error: parsedLogo.error }, 400);
  const parsedPhotos = parsePortfolioPhotos(input.portfolioPhotos);
  if (parsedPhotos.error) return json({ error: parsedPhotos.error }, 400);
  if ((parsedLogo.logo || parsedPhotos.photos.length) && input.mediaPermission !== true) {
    return json({ error: 'Confirm you can authorize display of the submitted images.' }, 400);
  }
  const totalMediaBytes = (parsedLogo.logo?.bytes.byteLength || 0) + parsedPhotos.photos.reduce((sum, photo) => sum + photo.bytes.byteLength, 0);
  if (totalMediaBytes > MAX_SUBMISSION_MEDIA_BYTES) return json({ error: 'The logo and portfolio photos must total no more than 4 MB.' }, 400);

  const instagramUrl = normalizeInstagram(input.instagram);
  if (input.instagram && !instagramUrl) return json({ error: 'Enter a valid Instagram handle or profile URL.' }, 400);
  const sessionSetting = clean(input.sessionSetting, 40);
  if (sessionSetting && !['Studio', 'On-location', 'Studio + on-location'].includes(sessionSetting)) {
    return json({ error: 'Choose a valid session setting.' }, 400);
  }
  const includesRetouched = input.includesRetouched === 'yes' || input.includesRetouched === true ? 1
    : input.includesRetouched === 'no' || input.includesRetouched === false ? 0 : null;
  if (input.includesRetouched != null && input.includesRetouched !== '' && ![true, false, 'yes', 'no'].includes(input.includesRetouched)) {
    return json({ error: 'Choose whether retouched images are included.' }, 400);
  }

  const profile = {
    name: clean(input.name, 120),
    website: clean(input.website, 500),
    email: clean(input.email, 254),
    area: clean(input.area, 120),
    price: clean(input.price, 20),
    specialty: clean(input.specialty, 1000),
    packageType: clean(input.packageType, 200),
    instagramUrl,
    sessionSetting,
    includesRetouched,
    logo: parsedLogo.logo,
    portfolioPhotos: parsedPhotos.photos,
  };
  const host = siteHost(profile.website);
  if (!/^https?:\/\//i.test(profile.website) || !profile.name || !host || !profile.email || !profile.area || !profile.specialty ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ||
    (profile.price && (!/^\d+(\.\d{1,2})?$/.test(profile.price) || Number(profile.price) > 1_000_000))) {
    return json({ error: 'Please check the required fields and try again.' }, 400);
  }

  const submissionId = `HS-${crypto.randomUUID().toUpperCase()}`;
  let inserted;
  try {
    const statements = [env.SUBMISSIONS_DB.prepare(`INSERT INTO profile_submissions
      (submission_id, approval_status, website_host, name, website, email, area, price, specialty, logo_data, logo_content_type, logo_filename, photographer_confirmation_status,
       instagram_url, session_setting, package_type, includes_retouched, media_permission)
      VALUES (?, 'PENDING', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)`)
      .bind(submissionId, host, profile.name, profile.website, profile.email, profile.area, profile.price || null,
        profile.specialty, profile.logo?.bytes || null, profile.logo?.contentType || null, profile.logo?.filename || null,
        profile.instagramUrl, profile.sessionSetting || null, profile.packageType || null, profile.includesRetouched, input.mediaPermission === true ? 1 : 0)];
    for (const [position, photo] of profile.portfolioPhotos.entries()) {
      statements.push(env.SUBMISSIONS_DB.prepare(`INSERT INTO submission_portfolio_photos
        (submission_id, website_host, position, filename, content_type, image_data) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(submissionId, host, position, photo.filename, photo.contentType, photo.bytes));
    }
    const results = await env.SUBMISSIONS_DB.batch(statements);
    inserted = results[0];
  } catch (error) {
    const detail = clean(error?.message || 'database error', 200);
    console.error('Profile submission could not be saved:', error?.name || 'Error', detail);
    return json({ error: 'We could not save your submission. Please try again later.' }, 503);
  }

  const row = {
    ...profile,
    submission_id: submissionId,
  };
  const delivery = await sendApprovalNotification(env, row);
  const notificationStatus = delivery.sent ? 'sent' : 'failed';
  try {
    await env.SUBMISSIONS_DB.prepare(`UPDATE profile_submissions
      SET notification_status = ?, notification_error = ?, notification_attempted_at = CURRENT_TIMESTAMP,
          approval_notice_sent_at = CASE WHEN ? = 'sent' THEN CURRENT_TIMESTAMP ELSE approval_notice_sent_at END,
          approval_notice_email_id = ?
      WHERE id = ?`)
      .bind(notificationStatus, delivery.sent ? null : clean(delivery.error, 200), notificationStatus, delivery.emailId || null, inserted.meta.last_row_id).run();
  } catch (error) {
    console.error('Could not update profile submission email status:', error?.name || 'database error');
  }
  if (!delivery.sent) console.error('Could not send profile submission notification:', delivery.error);

  const confirmation = await sendPhotographerConfirmation(env, row);
  const confirmationStatus = confirmation.sent ? 'sent' : 'failed';
  try {
    await env.SUBMISSIONS_DB.prepare(`UPDATE profile_submissions
      SET photographer_confirmation_status = ?, photographer_confirmation_attempted_at = CURRENT_TIMESTAMP,
          photographer_confirmation_email_id = ?
      WHERE id = ? AND photographer_confirmation_status = 'pending'`)
      .bind(confirmationStatus, confirmation.emailId || null, inserted.meta.last_row_id).run();
  } catch (error) {
    console.error('Could not update photographer confirmation status:', error?.name || 'database error');
  }
  if (!confirmation.sent) console.error('Could not send photographer submission confirmation:', confirmation.error);
  return json({ ok: true, saved: true, confirmation: confirmationStatus, submissionId }, 201);
}

const specialtyKeywords = [
  ['Actor headshots', /\b(?:actors?|acting|theatrical|auditions?)\b/i],
  ['Business headshots', /\b(?:business|corporate|executives?|linkedin|professional headshots)\b/i],
  ['Team headshots', /\b(?:teams?|staff headshots|employee headshots)\b/i],
  ['Personal branding', /\b(?:branding|brand portraits?)\b/i],
  ['Student headshots', /\b(?:students?|graduates?|graduation)\b/i],
];

function compactLabels(value) {
  const labels = String(value || '').split(/[,;\n•]+/).map(label => label.trim()).filter(Boolean);
  const prose = /[.!?:$]|\b(?:i|we|you|my|our|your|am|is|are|have|offer|offers|specialize|specializes|provide|provides)\b/i;
  return labels.every(label => label.length <= 32 && label.split(/\s+/).length <= 4 && !prose.test(label))
    ? [...new Set(labels)].slice(0, 12) : [];
}

function specialtyList(value) {
  const labels = compactLabels(value);
  return labels.length ? labels : specialtyKeywords.filter(([, pattern]) => pattern.test(value || '')).map(([label]) => label);
}

function photoUrl(id) { return `/api/photographer-photos/${id}`; }

async function reviewRequests(request, env, url) {
  if (!env.SUBMISSIONS_DB || !env.APPROVAL_LINK_ADMIN_KEY) return json({ error: 'The review editor is not configured.' }, 503);
  if (!await isReviewAuthorized(request, env)) return json({ error: 'Enter the correct review key.' }, 401);
  const db = env.SUBMISSIONS_DB;
  if (request.method === 'GET') {
    const id = url.searchParams.get('submission');
    if (!id) {
      const { results } = await db.prepare(`SELECT submission_id, name, area, created_at,
        (SELECT created_at FROM approval_audit_events WHERE submission_id = s.submission_id
          AND command = 'REQUEST_CHANGES' ORDER BY id DESC LIMIT 1) AS changes_requested_at
        FROM profile_submissions s WHERE approval_status = 'PENDING' ORDER BY id DESC`).all();
      return json(results);
    }
    const row = await db.prepare(`SELECT submission_id, name, area, price, specialty, website, email,
      instagram_url, package_type, session_setting, includes_retouched, logo_filename
      FROM profile_submissions WHERE submission_id = ? AND approval_status = 'PENDING'`).bind(id).first();
    if (!row) return json({ error: 'This submission is no longer pending.' }, 404);
    const photos = await db.prepare('SELECT id, filename FROM submission_portfolio_photos WHERE submission_id = ? ORDER BY position, id').bind(id).all();
    return json({ ...row, photos: photos.results });
  }
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  if (!isReviewOrigin(request)) return json({ error: 'Request origin is not allowed.' }, 403);
  if (!request.headers.get('content-type')?.includes('application/json')) return json({ error: 'Invalid request.' }, 415);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 8192) return json({ error: 'The review is too long.' }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid review.' }, 400);
  }
  if (!/^HS-[A-Z0-9-]{1,80}$/.test(body?.submissionId || '') ||
    !['PREVIEW', 'APPROVED', 'REJECTED', 'REQUEST_CHANGES'].includes(body.action)) {
    return json({ error: 'Invalid review.' }, 400);
  }
  const row = await db.prepare(`SELECT id, submission_id, website, email, instagram_url
    FROM profile_submissions WHERE submission_id = ? AND approval_status = 'PENDING'`).bind(body.submissionId).first();
  if (!row) return json({ error: 'This submission is no longer pending.' }, 409);
  const reason = clean(body.reason, 1000);
  if (body.action === 'REQUEST_CHANGES') return requestSubmissionChanges(env, row, reason);
  if (body.action === 'REJECTED' && !reason) return json({ error: 'Enter a rejection reason.' }, 422);
  let edits;
  if (body.action !== 'REJECTED') {
    const input = body.edits;
    const price = clean(input?.price, 20);
    edits = {
      name: clean(input?.name, 120),
      area: clean(input?.area, 120),
      specialty: clean(input?.specialty, 1000),
      price: price || null,
      package_type: clean(input?.package_type, 200) || null,
      session_setting: clean(input?.session_setting, 40) || null,
      includes_retouched: input?.includes_retouched === '1' ? 1 : input?.includes_retouched === '0' ? 0 : null,
    };
    if (!edits.name || !edits.area || !edits.specialty ||
      (price && (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) > 1_000_000)) ||
      (edits.session_setting && !['Studio', 'On-location', 'Studio + on-location'].includes(edits.session_setting))) {
      return json({ error: 'Check the required fields, price and session setting.' }, 422);
    }
    if (body.action === 'PREVIEW') return json(publicPhotographer({ ...row, ...edits }));
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  const tokens = await issueApprovalTokens(db, row.submission_id, nowSeconds);
  const token = body.action === 'APPROVED' ? tokens.approveToken : tokens.rejectToken;
  return handleApprovalDecision(request, env, nowSeconds, { token, action: body.action, edits, reason });
}

async function requestSubmissionChanges(env, row, reason) {
  if (!reason) return json({ error: 'Describe the changes the photographer should make.' }, 422);
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return json({ error: 'Follow-up email is not configured.' }, 503);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(reason));
  const requestId = 'headshot-changes/' + row.submission_id + '/' +
    Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  const delivery = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': requestId },
    body: JSON.stringify({
      from: env.RESEND_FROM, to: [row.email], reply_to: BUSINESS_EMAIL,
      subject: 'Changes requested for your Headshot Scout profile',
      text: 'We reviewed your submission (' + row.submission_id + '). Please reply with these updates:\n\n' + reason,
    }),
  });
  if (!delivery.ok) return json({ error: 'The change request could not be sent. The submission is still pending.' }, 502);
  await env.SUBMISSIONS_DB.prepare(`INSERT INTO approval_audit_events
    (submission_id, command, outcome, status_after, detail)
    SELECT ?, 'REQUEST_CHANGES', 'sent', 'PENDING', ?
    WHERE NOT EXISTS (SELECT 1 FROM approval_audit_events
      WHERE submission_id = ? AND command = 'REQUEST_CHANGES' AND detail = ?)`)
    .bind(row.submission_id, reason, row.submission_id, reason).run();
  return json({ message: 'Change request sent. The submission remains pending.' });
}

async function reviewImage(request, env, url) {
  if (!await isReviewAuthorized(request, env)) return json({ error: 'Unauthorized.' }, 401);
  const submissionId = url.searchParams.get('submission');
  const photoId = url.searchParams.get('photo');
  const row = photoId
    ? await env.SUBMISSIONS_DB.prepare(`SELECT p.image_data AS data, p.content_type AS type
        FROM submission_portfolio_photos p JOIN profile_submissions s ON s.submission_id = p.submission_id
        WHERE p.id = ? AND p.submission_id = ? AND s.approval_status = 'PENDING'`).bind(photoId, submissionId).first()
    : await env.SUBMISSIONS_DB.prepare(`SELECT logo_data AS data, logo_content_type AS type
        FROM profile_submissions WHERE submission_id = ? AND approval_status = 'PENDING'`).bind(submissionId).first();
  if (!row?.data || !Object.hasOwn(IMAGE_TYPES, row.type)) return json({ error: 'Image unavailable.' }, 404);
  return new Response(new Uint8Array(row.data), { headers: { 'Content-Type': row.type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

async function approvedPhotos(env, host) {
  const query = env.SUBMISSIONS_DB.prepare(`SELECT photo.id, photo.website_host, photo.filename
    FROM submission_portfolio_photos photo JOIN profile_submissions submission ON submission.submission_id = photo.submission_id
    WHERE submission.media_permission = 1 AND submission.approval_status = 'APPROVED' AND submission.publication_status IN ('PUBLISHED', 'DUPLICATE')
    ${host ? 'AND photo.website_host = ?' : ''}
    ORDER BY photo.position, photo.id`);
  const result = await (host ? query.bind(host) : query).all();
  return result.results || [];
}

function publicPhotographer(row, update = {}) {
  const replaceExisting = Boolean(update.exact_identity_verified);
  const name = replaceExisting && update.name ? update.name : row.name;
  const area = replaceExisting && update.area ? update.area : row.area;
  const specialty = replaceExisting && update.specialty ? update.specialty : row.specialty;
  const packageType = replaceExisting && update.package_type ? update.package_type : row.package_type || update.package_type;
  const sessionSetting = replaceExisting && update.session_setting ? update.session_setting : row.session_setting || update.session_setting;
  const instagramUrl = replaceExisting && update.instagram_url ? update.instagram_url : row.instagram_url || update.instagram_url;
  const includesRetouched = replaceExisting && update.includes_retouched != null ? update.includes_retouched : row.includes_retouched ?? update.includes_retouched;
  const priceValue = replaceExisting && update.price != null ? update.price : row.price;
  const specialties = specialtyList(specialty);
  const packageTypes = compactLabels(packageType);
  const price = priceValue == null || priceValue === '' ? null : Number(priceValue);
  const pkg = {
    name: 'Headshot session', price, editedImages: 0, looks: 1,
    includesRetouched: includesRetouched == null ? null : Boolean(includesRetouched),
    kinds: packageTypes.length ? packageTypes : ['Headshot session'],
    summary: 'Contact the photographer for current package and session details.',
  };
  return {
    id: `submitted-${row.id}`,
    submissionId: row.submission_id,
    slug: row.slug,
    name,
    subtitle: 'NYC headshot photographer',
    city: 'New York',
    neighborhood: area,
    description: specialty,
    specialties: specialties.length ? specialties : ['Headshots'],
    settings: sessionSetting ? [sessionSetting] : [],
    checked: 'New listing',
    source: row.website,
    startingPrice: price,
    featuredPackage: pkg,
    packages: [pkg],
    packageTypes,
    includesRetouched: includesRetouched == null ? null : Boolean(includesRetouched),
    portfolioImages: row.portfolioImages || [],
    logoUrl: row.logo_filename ? `/api/photographer-logos/${row.id}` : null,
    logoKind: row.logo_filename ? 'brand' : 'unavailable',
    instagramUrl: instagramUrl || null,
  };
}

async function approvedRows(env) {
  const result = await env.SUBMISSIONS_DB.prepare(`SELECT id, submission_id, slug, name, website, website_host, area, price, specialty, CASE WHEN media_permission = 1 THEN logo_filename END AS logo_filename,
      instagram_url, session_setting, package_type, includes_retouched
    FROM profile_submissions WHERE approval_status = 'APPROVED' AND publication_status = 'PUBLISHED' AND slug IS NOT NULL
    ORDER BY approved_at DESC LIMIT 5000`).all();
  return result.results || [];
}

async function publicPhotographers(env) {
  const [rows, photos, updates] = await Promise.all([
    approvedRows(env),
    approvedPhotos(env),
    env.SUBMISSIONS_DB.prepare('SELECT * FROM photographer_listing_updates').all(),
  ]);
  const updatesByHost = new Map((updates.results || []).map(update => [update.website_host, update]));
  const photosByHost = new Map();
  for (const photo of photos) {
    const list = photosByHost.get(photo.website_host) || [];
    list.push({ id: photo.id, url: photoUrl(photo.id), alt: photo.filename });
    photosByHost.set(photo.website_host, list);
  }
  return json(rows.map(row => publicPhotographer({ ...row, portfolioImages: photosByHost.get(row.website_host) || [] }, updatesByHost.get(row.website_host))), 200);
}

async function publicPhotographerUpdates(env) {
  const [updates, photos] = await Promise.all([
    env.SUBMISSIONS_DB.prepare(`SELECT website_host, instagram_url, session_setting, package_type, includes_retouched,
        exact_identity_verified, name, area, price, specialty
      FROM photographer_listing_updates`).all(),
    approvedPhotos(env),
  ]);
  const result = Object.create(null);
  for (const update of updates.results || []) {
    result[update.website_host] = {
      replaceExisting: Boolean(update.exact_identity_verified),
      name: update.name,
      area: update.area,
      price: update.price == null || update.price === '' ? null : Number(update.price),
      description: update.specialty,
      specialties: specialtyList(update.specialty),
      instagramUrl: update.instagram_url,
      settings: update.session_setting ? [update.session_setting] : [],
      packageTypes: compactLabels(update.package_type),
      includesRetouched: update.includes_retouched == null ? null : Boolean(update.includes_retouched),
      portfolioImages: [],
    };
  }
  for (const photo of photos) {
    if (result[photo.website_host]) result[photo.website_host].portfolioImages.push({ id: photo.id, url: photoUrl(photo.id), alt: photo.filename });
  }
  return json(result);
}

async function publicPhotographerResearch(env) {
  const result = await env.SUBMISSIONS_DB.prepare(`SELECT website_host, research_kind, entity_key, metric_key,
      metric_value, source_url, verified_at, status, note
    FROM photographer_research_evidence
    ORDER BY website_host, research_kind, entity_key, metric_key`).all();
  return json(result.results || []);
}

async function publicLogo(env, id) {
  const row = await env.SUBMISSIONS_DB.prepare(`SELECT logo_data, logo_content_type FROM profile_submissions
    WHERE id = ? AND approval_status = 'APPROVED' AND publication_status = 'PUBLISHED' AND slug IS NOT NULL AND media_permission = 1`)
    .bind(id).first();
  if (!row?.logo_data) return new Response('Not found', { status: 404 });
  const bytes = row.logo_data instanceof Uint8Array ? row.logo_data : new Uint8Array(row.logo_data);
  return new Response(bytes, { headers: { 'Content-Type': row.logo_content_type || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400' } });
}

async function publicPortfolioPhoto(env, id) {
  const row = await env.SUBMISSIONS_DB.prepare(`SELECT photo.image_data, photo.content_type FROM submission_portfolio_photos photo
    JOIN profile_submissions submission ON submission.submission_id = photo.submission_id
    WHERE photo.id = ? AND submission.media_permission = 1 AND submission.approval_status = 'APPROVED'
      AND submission.publication_status IN ('PUBLISHED', 'DUPLICATE')`).bind(id).first();
  if (!row?.image_data) return new Response('Not found', { status: 404 });
  const bytes = row.image_data instanceof Uint8Array ? row.image_data : new Uint8Array(row.image_data);
  return new Response(bytes, { headers: { 'Content-Type': row.content_type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400' } });
}

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function portfolioGallery(name, photos, panelClass) {
  if (!photos.length) return '';
  const images = (photos || []).map((photo, index) => `<img src="/api/photographer-photos/${photo.id}" alt="${esc(name)} portfolio photo ${index + 1}" loading="lazy" decoding="async" ${index ? 'hidden' : ''}>`).join('');
  const gallery = images ? `<section class="${panelClass}"><h2>Portfolio</h2><div class="gallery">${images}</div>${photos.length > 1 ? '<button type="button" id="previous">Previous</button> <button type="button" id="next">Next</button><span id="count"></span>' : ''}</section>` : '';
  const galleryScript = photos.length > 1 ? '<script>(()=>{const images=[...document.querySelectorAll(".gallery img")];let active=0;const show=()=>{images.forEach((image,index)=>image.hidden=index!==active);document.querySelector("#count").textContent=(active+1)+" / "+images.length};document.querySelector("#previous").onclick=()=>{active=(active+images.length-1)%images.length;show()};document.querySelector("#next").onclick=()=>{active=(active+1)%images.length;show()};show()})();</script>' : '';
  return `<style>.gallery{aspect-ratio:16/9;background:#eff2eb}.gallery img{width:100%;height:100%;object-fit:contain}.gallery img[hidden]{display:none}</style>${gallery}${galleryScript}`;
}

function submittedProfileIndexable(row) {
  return directoryProfileIndexable({ source: row.website, name: row.name, description: row.specialty });
}

function submittedProfileHtml(row, indexable) {
  const canonical = SITE_ORIGIN + photographerProfilePath(row);
  const title = `${row.name} — Headshot Photographer in ${row.area} | Headshot Scout`;
  const summary = `${row.name} in ${row.area}. Headshot specialties: ${row.specialty}.`.replace(/\s+/g, ' ');
  const description = summary.length <= 175 ? summary : summary.slice(0, 172).replace(/\s+\S*$/, '') + '…';
  const specialties = specialtyList(row.specialty);
  const price = row.price == null ? 'Contact for current pricing' : `$${Number(row.price).toLocaleString('en-US')}`;
  const schema = JSON.stringify({ '@context': 'https://schema.org', '@type': 'ProfessionalService', name: row.name, url: row.website, description, areaServed: row.area, knowsAbout: specialties }).replace(/</g, '\\u003c');
  const fallback = `<span class="monogram" data-preview-source="${esc(row.website)}" aria-hidden="true" ${row.logo_filename ? 'hidden' : ''}>${esc(photographerInitials(row.name))}</span>`;
  const logo = row.logo_filename ? `<img src="/api/photographer-logos/${row.id}" alt="${esc(row.name)} logo" width="180" height="110" style="object-fit:contain;background:#fff;border:1px solid #e8e8e1;border-radius:8px;padding:10px" onerror="this.hidden=true;this.nextElementSibling.hidden=false">${fallback}` : fallback;
  const profileDetails = [row.instagram_url ? `<p><a href="${esc(row.instagram_url)}" rel="nofollow noopener">Instagram profile</a></p>` : '', row.session_setting ? `<p><strong>Session setting:</strong> ${esc(row.session_setting)}</p>` : '', row.package_type ? `<p><strong>Package type:</strong> ${esc(row.package_type)}</p>` : '', row.includes_retouched == null ? '' : `<p><strong>Retouched images included:</strong> ${row.includes_retouched ? 'Yes' : 'No'}</p>`].join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}">${socialMetadata(title, description, canonical)}<link rel="canonical" href="${esc(canonical)}"><meta name="robots" content="${indexable ? 'index,follow' : 'noindex,follow'}"><script src="/site-tools.js" defer></script><script type="application/ld+json">${schema}</script><style>body{margin:0;background:#f7f7f4;color:#242c26;font:16px/1.65 Arial,sans-serif}.top{padding:18px 5%;border-bottom:1px solid #e8e8e1}.top a,.main a{color:#264b3b}.main{max-width:900px;margin:48px auto;padding:0 24px}.kicker{font-size:12px;letter-spacing:1.3px;color:#6d7867}.hero{display:flex;align-items:center;gap:28px;margin:22px 0 32px}.monogram{display:grid;place-items:center;width:110px;height:88px;flex:none;background:#eaf0e6;color:#294e40;border-radius:8px;font-weight:700;font-size:32px}.monogram[hidden]{display:none}.official{display:inline-block;background:#294e40;color:#fff!important;padding:8px 14px;border-radius:6px;text-decoration:none}@media(max-width:520px){.main{margin:22px auto}.hero{flex-wrap:wrap;gap:12px}.hero h1{overflow-wrap:anywhere}}.hero h1{font:500 clamp(32px,6vw,48px)/1.1 Georgia,serif;margin:8px 0}.panel{background:#fff;border:1px solid #e8e8e1;border-radius:10px;padding:24px;margin:16px 0}.tags{display:flex;gap:8px;flex-wrap:wrap;padding:0;list-style:none}.tags li{padding:5px 10px;background:#f0f3ed;border-radius:999px;font-size:13px}</style></head><body><header class="top"><a href="/">Headshot Scout</a></header><main class="main"><p class="kicker"><a href="/">Home</a> / <a href="${DIRECTORY_PATH}">Photographers</a> / Approved profile</p><section class="hero">${logo}<div><p>${esc(photographerLocation(row.area, 'New York'))}</p><h1>${esc(row.name)}</h1><p><strong>${row.price == null ? esc(price) : `Starting at ${esc(price)}`}</strong></p><a class="official" href="${esc(row.website)}" rel="nofollow noopener">Official website</a></div></section>${portfolioGallery(row.name, row.portfolioImages, 'panel')}<section class="panel"><h2>Headshot services</h2><p>${esc(row.specialty)}</p><ul class="tags">${specialties.map(specialty => `<li>${esc(specialty)}</li>`).join('')}</ul>${profileDetails}<p><strong>Starting price:</strong> ${esc(price)}</p><p><a href="${esc(row.website)}" rel="nofollow noopener">Visit photographer website ↗</a></p></section><p>Headshot Scout summarizes public listing details. Confirm current services and pricing directly with the photographer.</p><p>Submitted by the provider or a directory contributor. ${resourceLinks}.</p><footer>${trustLinks}</footer></main></body></html>`;
}

async function submittedProfilePage(env, slug) {
  const row = await env.SUBMISSIONS_DB.prepare(`SELECT id, submission_id, slug, name, website, website_host, area, price, specialty, CASE WHEN media_permission = 1 THEN logo_filename END AS logo_filename, instagram_url, session_setting, package_type, includes_retouched
    FROM profile_submissions WHERE slug = ? AND approval_status = 'APPROVED' AND publication_status = 'PUBLISHED' LIMIT 1`).bind(slug).first();
  if (!row) return null;
  const indexable = submittedProfileIndexable(row);
  const update = await env.SUBMISSIONS_DB.prepare('SELECT * FROM photographer_listing_updates WHERE website_host = ? LIMIT 1').bind(row.website_host).first();
  if (update?.exact_identity_verified) {
    row.name = update.name || row.name;
    row.area = update.area || row.area;
    row.price = update.price ?? row.price;
    row.specialty = update.specialty || row.specialty;
    row.instagram_url = update.instagram_url || row.instagram_url;
    row.session_setting = update.session_setting || row.session_setting;
    row.package_type = update.package_type || row.package_type;
    row.includes_retouched = update.includes_retouched ?? row.includes_retouched;
  }
  row.portfolioImages = await approvedPhotos(env, row.website_host);
  return new Response(submittedProfileHtml(row, indexable), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
}

async function dynamicSitemap(request, env) {
  const base = await env.ASSETS.fetch(request);
  if (!base.ok) return base;
  let results;
  try {
    ({ results } = await env.SUBMISSIONS_DB.prepare(`SELECT slug, name, website, specialty FROM profile_submissions
    WHERE approval_status = 'APPROVED' AND publication_status = 'PUBLISHED' AND slug IS NOT NULL
    ORDER BY slug`).all());
  } catch (error) {
    console.error('Could not load approved profiles for the sitemap:', error);
    return base;
  }
  if (!results.length) return base;
  const xml = await base.text();
  const locations = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]));
  for (const row of results) {
    if (submittedProfileIndexable(row) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug)) locations.add(SITE_ORIGIN + photographerProfilePath(row));
  }
  const body = [...locations].map(location => `  <url><loc>${location}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}

const existingProfiles = new Map(photographers.map(profile => [photographerProfilePath(profile), profile]));

async function existingProfileGallery(response, env, pathname) {
  const profile = existingProfiles.get(pathname);
  if (!profile || !response.ok || !response.headers.get('Content-Type')?.startsWith('text/html')) return response;
  try {
    const photos = await approvedPhotos(env, websiteHost(profile.source));
    if (!photos.length) return response;
    return new HTMLRewriter().on('.seo-profile-top', {
      element(element) {
        element.after(portfolioGallery(profile.name, photos, 'seo-panel'), { html: true });
      },
    }).transform(response);
  } catch (error) {
    console.error('Could not load existing profile portfolio:', error);
    return response;
  }
}

function directoryIndexing(response, url) {
  if (!url.search || !response.ok || !response.headers.get('Content-Type')?.startsWith('text/html')) return response;
  const listingPage = url.pathname === '/' || url.pathname.startsWith(DIRECTORY_PATH) || url.pathname.startsWith('/areas/');
  if (!listingPage || [...url.searchParams.keys()].every(key => /^(utm_[a-z_]+|gclid|fbclid)$/i.test(key))) return response;
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex, follow');
  return new Response(response.body, { status: response.status, headers });
}

function publicAssetResponse(response, url, method) {
  const location = response.headers.get('Location');
  const canonicalPath = url.pathname === '/index.html' ? '/' : url.pathname + '/';
  if ((method === 'GET' || method === 'HEAD') && response.status === 307 &&
      (location === canonicalPath || location === canonicalPath + url.search)) {
    return Response.redirect(SITE_ORIGIN + canonicalPath + url.search, 301);
  }
  return directoryIndexing(response, url);
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refreshWebsitePreviews(env.SUBMISSIONS_DB, event.scheduledTime));
    const [submitted, evidence] = await Promise.all([publicPhotographers(env), publicPhotographerResearch(env)]);
    const records = await evidence.json();
    const profiles = [...photographers, ...await submitted.json()];
    const sources = [...new Set([
      ...profiles.flatMap(profile => [profile.source, profile.pricingResearch?.sourceUrl]),
      ...records.filter(record => record.research_kind === 'pricing').map(record => record.source_url),
    ].filter(Boolean))].sort();
    const batchSize = 8;
    const day = Math.floor(event.scheduledTime / 86400000);
    const offset = (day % Math.ceil(sources.length / batchSize)) * batchSize;
    const checks = [];
    for (let index = offset; index < Math.min(offset + batchSize, sources.length); index += 4) {
      checks.push(...await Promise.all(sources.slice(index, Math.min(index + 4, offset + batchSize)).map(source => checkSource(source))));
    }
    console.log('Daily directory source audit', JSON.stringify({
      ...auditListings(profiles, records, event.scheduledTime),
      sourcesChecked: checks.length,
      sourceIssues: checks.filter(check => typeof check.status !== 'number' || check.status < 200 || check.status >= 300),
    }));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if ((url.hostname === 'www.headshotscout.com') || (url.hostname === 'headshotscout.com' && url.protocol === 'http:')) {
      return Response.redirect(SITE_ORIGIN + url.pathname + url.search, 301);
    }
    if (url.pathname === '/admin/decision' && request.method === 'GET') return Response.redirect(SITE_ORIGIN + '/admin/review#', 302);
    if (url.pathname === '/admin/review' && request.method === 'GET') return reviewEditorPage();
    if (url.pathname === '/api/admin/review' || (url.pathname === '/api/admin/review-image' && request.method === 'GET')) {
      try {
        return url.pathname.endsWith('review-image') ? await reviewImage(request, env, url) : await reviewRequests(request, env, url);
      } catch (error) {
        console.error('Headshot Scout review request failed:', error?.name || 'Error');
        return json({ error: 'The review request could not be completed. Reload the queue before retrying.' }, 500);
      }
    }
    if (url.pathname === '/api/admin/approval-decision') return handleApprovalDecision(request, env);
    if (url.pathname === '/api/admin/approval-links') return reissueApprovalLinks(request, env);
    if (url.pathname === '/api/ad-eligibility' && request.method === 'GET') {
      return json({ eligible: request.cf?.country === 'US' &&
        request.headers.get('Sec-GPC') !== '1' && request.headers.get('DNT') !== '1' });
    }
    if (url.pathname === '/api/profile-submissions') {
      if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
      return submitProfile(request, env);
    }
    if (url.pathname === '/api/photographers' && request.method === 'GET') return publicPhotographers(env);
    if (url.pathname === '/api/photographer-updates' && request.method === 'GET') return publicPhotographerUpdates(env);
    if (url.pathname === '/api/photographer-research' && request.method === 'GET') return publicPhotographerResearch(env);
    if (url.pathname === '/api/website-previews' && request.method === 'GET') {
      const { results } = await env.SUBMISSIONS_DB.prepare(
        'SELECT website_url, image_url FROM website_previews WHERE image_url IS NOT NULL'
      ).all();
      return json(Object.fromEntries(results.map(row => [row.website_url, row.image_url])));
    }
    const logoMatch = url.pathname.match(/^\/api\/photographer-logos\/(\d+)$/);
    if (logoMatch && request.method === 'GET') return publicLogo(env, Number(logoMatch[1]));
    const photoMatch = url.pathname.match(/^\/api\/photographer-photos\/(\d+)$/);
    if (photoMatch && request.method === 'GET') return publicPortfolioPhoto(env, Number(photoMatch[1]));
    if (url.pathname === PRICE_REPORT_PATH && request.method === 'GET') {
      const asset = await env.ASSETS.fetch(request);
      if (!asset.ok || !env.SUBMISSIONS_DB) return asset;
      try {
        const evidence = await (await publicPhotographerResearch(env)).json();
        const report = priceReport(photographers, evidence);
        return new HTMLRewriter().on('#price-data', {
          element(element) { element.replace(report, { html: true }); },
        }).transform(asset);
      } catch (error) {
        console.error('Could not refresh the pricing report:', error?.name || 'Error');
        return new HTMLRewriter().on('#price-data', {
          element(element) { element.replace('<p>Current pricing evidence is temporarily unavailable. The calculator below still works.</p>', { html: true }); },
        }).transform(asset);
      }
    }
    if (url.pathname === '/sitemap.xml' && request.method === 'GET') return dynamicSitemap(request, env);
    if (['GET', 'HEAD'].includes(request.method) && /\/page\/1\/?$/.test(url.pathname) &&
        (url.pathname.startsWith(DIRECTORY_PATH) || url.pathname.startsWith('/areas/'))) {
      const target = new URL(url);
      target.pathname = url.pathname.replace(/page\/1\/?$/, '');
      if ((await env.ASSETS.fetch(new Request(target, { method: 'HEAD' }))).ok) {
        return Response.redirect(SITE_ORIGIN + target.pathname + target.search, 301);
      }
    }
    const profileMatch = url.pathname.match(/^\/new-york\/headshot-photographers\/([a-z0-9-]+)\/?$/i);
    if (profileMatch && ['GET', 'HEAD'].includes(request.method)) {
      const slug = profileMatch[1].toLowerCase();
      let page;
      try {
        page = await submittedProfilePage(env, slug);
      } catch (error) {
        console.error('Could not load approved profile:', error);
        const fallback = await env.ASSETS.fetch(request);
        return fallback.status === 404
          ? new Response('Profile temporarily unavailable.', { status: 503, headers: { 'Retry-After': '300' } })
          : publicAssetResponse(fallback, url, request.method);
      }
      if (page) {
        const canonicalPath = photographerProfilePath({ slug });
        if (url.pathname !== canonicalPath) return Response.redirect(SITE_ORIGIN + canonicalPath + url.search, 301);
        const response = request.method === 'HEAD' ? new Response(null, { headers: page.headers }) : page;
        return directoryIndexing(response, url);
      }
    }
    const asset = await env.ASSETS.fetch(request);
    const response = profileMatch && request.method === 'GET' && env.SUBMISSIONS_DB
      ? await existingProfileGallery(asset, env, url.pathname)
      : asset;
    return publicAssetResponse(response, url, request.method);
  },
};
