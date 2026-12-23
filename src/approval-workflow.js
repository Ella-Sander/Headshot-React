import { photographers as directoryPhotographers } from './data/photographers.js';

export const BUSINESS_EMAIL = 'headshotscout.support@gmail.com';
const SITE_ORIGIN = 'https://headshotscout.com';
const DECISION_PAGE = `${SITE_ORIGIN}/admin/decision`;
const TOKEN_LIFETIME_SECONDS = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();

const clean = (value, maxLength = 400) => String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, maxLength);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function websiteHost(value) {
  try { return new URL(value).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
}

const staticHosts = new Set(directoryPhotographers.map(profile => websiteHost(profile.source)).filter(Boolean));

function slugPart(value) {
  return String(value || '').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 55);
}

export function makeProfileSlug(row) {
  const base = [slugPart(row.name), slugPart(row.area), slugPart(row.submission_id)].filter(Boolean).join('-');
  return base.slice(0, 180);
}

function isCompleteSubmission(row) {
  if (!row?.name?.trim() || !row?.website?.trim() || !row?.email?.trim() || !row?.area?.trim() || !row?.specialty?.trim()) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email.trim())) return false;
  try { return ['http:', 'https:'].includes(new URL(row.website).protocol); } catch { return false; }
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function tokenHash(token) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token)));
  return [...digest].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function issueApprovalTokens(db, submissionId, nowSeconds = Math.floor(Date.now() / 1000)) {
  const expiresAt = nowSeconds + TOKEN_LIFETIME_SECONDS;
  const approveToken = randomToken();
  const rejectToken = randomToken();
  const approveHash = await tokenHash(approveToken);
  const rejectHash = await tokenHash(rejectToken);
  if (approveHash === rejectHash) throw new Error('Could not create unique approval tokens.');

  const results = await db.batch([
    db.prepare(`INSERT INTO approval_action_tokens (token_hash, submission_id, action, expires_at)
      SELECT ?, ?, 'APPROVED', ? WHERE EXISTS (
        SELECT 1 FROM profile_submissions WHERE submission_id = ? AND approval_status = 'PENDING'
      )`).bind(approveHash, submissionId, expiresAt, submissionId),
    db.prepare(`INSERT INTO approval_action_tokens (token_hash, submission_id, action, expires_at)
      SELECT ?, ?, 'REJECTED', ? WHERE EXISTS (
        SELECT 1 FROM profile_submissions WHERE submission_id = ? AND approval_status = 'PENDING'
      )`).bind(rejectHash, submissionId, expiresAt, submissionId),
  ]);
  if (results.some(result => result.meta?.changes !== 1)) throw new Error('Approval links can only be issued for a pending submission.');
  return { approveToken, rejectToken, approveHash, expiresAt };
}

export function buildApprovalEmail(row) {
  const reviewUrl = SITE_ORIGIN + '/admin/review?submission=' + encodeURIComponent(row.submission_id);
  return {
    subject: 'Headshot Scout profile awaiting review [' + row.submission_id + ']',
    text: 'Submission ID: ' + row.submission_id + '\nReview in Headshot Scout: ' + reviewUrl,
    html: '<p>A photographer profile is awaiting review.</p><p><a href="' + escapeHtml(reviewUrl) + '">Open the review editor</a></p>',
  };
}

export async function sendApprovalNotification(env, row) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return { sent: false, error: 'Resend secrets are not configured.' };
  try {
    const content = buildApprovalEmail(row);
    const email = {
      from: env.RESEND_FROM,
      to: [BUSINESS_EMAIL],
      reply_to: BUSINESS_EMAIL,
      subject: content.subject,
      text: content.text,
      html: content.html,
      headers: { 'X-Headshot-Submission-ID': row.submission_id },
    };
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `approval-notification/${row.submission_id}/${crypto.randomUUID()}` },
      body: JSON.stringify(email),
    });
    if (!response.ok) return { sent: false, error: `Resend returned HTTP ${response.status}` };
    const result = await response.json().catch(() => ({}));
    return { sent: true, emailId: result.id || null };
  } catch (error) {
    return { sent: false, error: `Approval notification could not be prepared or sent (${error?.name || 'Error'}).` };
  }
}

export async function sendPhotographerConfirmation(env, row) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) return { sent: false, error: 'Resend secrets are not configured.' };
  const email = {
    from: env.RESEND_FROM,
    to: [row.email],
    subject: 'We received your Headshot Scout submission!',
    text: `Hi there,\n\nThank you for submitting your photography profile to Headshot Scout!\n\nWe've successfully received your submission and our team will review it.\n\nWe appreciate you being part of the Headshot Scout community!\n\nBest,\nThe Headshot Scout Team\nhttps://headshotscout.com`,
  };
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `photographer-confirmation/${row.submission_id}` },
      body: JSON.stringify(email),
    });
    if (!response.ok) return { sent: false, error: `Resend returned HTTP ${response.status}` };
    const result = await response.json().catch(() => ({}));
    return { sent: true, emailId: result.id || null };
  } catch (error) {
    return { sent: false, error: `Delivery error: ${error?.name || 'unknown error'}` };
  }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

async function writeApprovalError(env, error) {
  try {
    await env.SUBMISSIONS_DB.prepare(`INSERT INTO approval_processing_errors (stage, error_type, detail)
      VALUES ('secure_approval_decision', ?, ?)`)
      .bind(clean(error?.name || 'Error', 80), clean(error?.message || 'Database operation failed.', 250)).run();
  } catch {
    // Keep the response generic even if D1 is unavailable for error recording.
  }
  console.error('Secure approval decision failed:', error?.name || 'Error');
}

function getPublicationStatus(row) {
  const host = websiteHost(row.website);
  const duplicateStatic = staticHosts.has(host);
  return { host, duplicateStatic };
}

export function isReviewOrigin(request) {
  const origin = request.headers.get('origin');
  const url = new URL(request.url);
  const isLocalOrigin = ['localhost', '127.0.0.1'].includes(url.hostname);
  return origin === url.origin && (url.origin === SITE_ORIGIN || isLocalOrigin) && request.headers.get('sec-fetch-site') !== 'cross-site';
}

export async function handleApprovalDecision(request, env, nowSeconds = Math.floor(Date.now() / 1000), editorDecision) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  if (!isReviewOrigin(request)) return json({ error: 'Request origin is not allowed.' }, 403);
  if (!await isReviewAuthorized(request, env)) return json({ error: 'Unauthorized.' }, 401);
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return json({ error: 'Invalid request.' }, 415);

  let body = editorDecision;
  if (!body) {
    try {
      const raw = await request.text();
      if (raw.length > 2048) return json({ error: 'Invalid decision request.' }, 400);
      body = JSON.parse(raw);
    } catch {
      return json({ error: 'Invalid decision request.' }, 400);
    }
  }
  const { token, action } = body || {};
  if (!/^[A-Za-z0-9_-]{43}$/.test(token || '') || !['APPROVED', 'REJECTED'].includes(action)) return json({ error: 'Invalid or expired decision link.' }, 404);

  try {
    const hash = await tokenHash(token);
    const grant = await env.SUBMISSIONS_DB.prepare(`SELECT token_hash, submission_id, action, expires_at, used_at, decision_result
      FROM approval_action_tokens WHERE token_hash = ? LIMIT 1`).bind(hash).first();
    if (!grant || grant.action !== action) return json({ error: 'Invalid or expired decision link.' }, 404);
    if (grant.used_at) {
      if (grant.decision_result === 'EXPIRED') return json({ error: 'This decision link has expired. Request a new administrator notification.' }, 410);
      const previousRow = await env.SUBMISSIONS_DB.prepare(`SELECT approval_status, publication_status FROM profile_submissions
        WHERE submission_id = ? LIMIT 1`).bind(grant.submission_id).first();
      const sameDecision = action === 'REJECTED'
        ? grant.decision_result === 'REJECTED' && previousRow?.approval_status === 'REJECTED' && previousRow.publication_status === 'NOT_PUBLISHED'
        : (grant.decision_result === 'APPROVED' && previousRow?.approval_status === 'APPROVED' && previousRow.publication_status === 'PUBLISHED') ||
          (grant.decision_result === 'DUPLICATE' && previousRow?.approval_status === 'APPROVED' && previousRow.publication_status === 'DUPLICATE');
      if (!sameDecision) return json({ error: 'This decision link has already been used.' }, 409);
      const duplicate = previousRow.publication_status === 'DUPLICATE';
      return json({
        ok: true,
        action,
        publicationStatus: previousRow.publication_status,
        title: action === 'REJECTED' ? 'Application rejected' : duplicate ? 'Approved; duplicate not published' : 'Profile approved and published',
        message: action === 'REJECTED'
          ? 'The application was rejected and remains unpublished.'
          : duplicate
            ? 'The application was approved, but an existing directory profile uses this website, so no duplicate profile was published.'
            : 'The profile was approved and published to the directory.',
        replayed: true,
      });
    }
    if (grant.expires_at <= nowSeconds) {
      await env.SUBMISSIONS_DB.prepare(`UPDATE approval_action_tokens SET used_at = CURRENT_TIMESTAMP, decision_result = 'EXPIRED'
        WHERE token_hash = ? AND used_at IS NULL AND expires_at <= ?`).bind(hash, nowSeconds).run();
      return json({ error: 'This decision link has expired. Request a new administrator notification.' }, 410);
    }

    const row = await env.SUBMISSIONS_DB.prepare('SELECT * FROM profile_submissions WHERE submission_id = ? LIMIT 1').bind(grant.submission_id).first();
    if (!row) return json({ error: 'Submission was not found.' }, 404);
    if (row.approval_status !== 'PENDING') return json({ error: 'This application already has a final decision.' }, 409);
    if (action === 'APPROVED' && editorDecision?.edits) Object.assign(row, editorDecision.edits);
    if (action === 'APPROVED' && !isCompleteSubmission(row)) return json({ error: 'This application is incomplete and cannot be published.' }, 422);

    const { host, duplicateStatic } = getPublicationStatus(row);
    const existing = action === 'APPROVED' && host
      ? await env.SUBMISSIONS_DB.prepare(`SELECT submission_id, website, email FROM profile_submissions
          WHERE website_host = ? AND approval_status = 'APPROVED' AND publication_status = 'PUBLISHED' LIMIT 1`).bind(host).first()
      : null;
    const savedIdentity = action === 'APPROVED' && host
      ? await env.SUBMISSIONS_DB.prepare(`SELECT identity_website, identity_email FROM photographer_listing_updates
          WHERE website_host = ? LIMIT 1`).bind(host).first()
      : null;
    const replaceExistingDetails = action === 'APPROVED' && (
      (existing?.website === row.website && existing?.email === row.email) ||
      (savedIdentity?.identity_website === row.website && savedIdentity?.identity_email === row.email)
    );
    const duplicate = action === 'APPROVED' && (!host || duplicateStatic || Boolean(existing));
    const publicationStatus = action === 'REJECTED' ? 'NOT_PUBLISHED' : duplicate ? 'DUPLICATE' : 'PUBLISHED';
    const slug = action === 'APPROVED' && !duplicate ? makeProfileSlug(row) : null;
    const outcome = action === 'REJECTED' ? 'rejected' : duplicate ? 'approved_duplicate' : 'approved_published';
    const tokenResult = action === 'REJECTED' ? 'REJECTED' : duplicate ? 'DUPLICATE' : 'APPROVED';

    const statements = [
      env.SUBMISSIONS_DB.prepare(`UPDATE profile_submissions
        SET approval_status = ?, publication_status = ?,
            approved_at = CASE WHEN ? = 'APPROVED' THEN CURRENT_TIMESTAMP ELSE approved_at END,
            slug = ?, website_host = ?, name = ?, area = ?, price = ?, specialty = ?, package_type = ?,
            session_setting = ?, includes_retouched = ?
        WHERE submission_id = ? AND approval_status = 'PENDING'
          AND EXISTS (SELECT 1 FROM approval_action_tokens WHERE token_hash = ? AND action = ? AND used_at IS NULL AND expires_at > ?)`)
        .bind(action, publicationStatus, action, slug, action === 'APPROVED' ? host : row.website_host,
          row.name, row.area, row.price, row.specialty, row.package_type, row.session_setting, row.includes_retouched,
          row.submission_id, hash, action, nowSeconds),
      env.SUBMISSIONS_DB.prepare(`UPDATE approval_action_tokens
        SET used_at = CURRENT_TIMESTAMP, decision_at = CURRENT_TIMESTAMP, decision_result = ?
        WHERE token_hash = ? AND action = ? AND used_at IS NULL AND expires_at > ? AND changes() = 1`)
        .bind(tokenResult, hash, action, nowSeconds),
      env.SUBMISSIONS_DB.prepare(`INSERT INTO approval_audit_events
        (submission_id, gmail_thread_id, gmail_message_id, actor_email, command, outcome, status_after, detail, approval_token_hash)
        SELECT ?, NULL, NULL, NULL, ?, ?, ?, ?, ? WHERE changes() = 1`)
        .bind(row.submission_id, action, outcome, action, editorDecision?.reason ||
          (duplicate ? 'An existing directory profile already uses this website.' : 'Decision confirmed in the Headshot Scout editor.'), hash),
      env.SUBMISSIONS_DB.prepare(`INSERT INTO photographer_listing_updates
        (website_host, identity_website, identity_email, instagram_url, session_setting, package_type, includes_retouched,
         name, area, price, specialty, exact_identity_verified)
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ? = 'APPROVED' AND EXISTS (
          SELECT 1 FROM profile_submissions WHERE submission_id = ? AND approval_status = 'APPROVED'
        )
        ON CONFLICT(website_host) DO UPDATE SET
          identity_website = COALESCE(photographer_listing_updates.identity_website, excluded.identity_website),
          identity_email = COALESCE(photographer_listing_updates.identity_email, excluded.identity_email),
          instagram_url = COALESCE(NULLIF(photographer_listing_updates.instagram_url, ''), excluded.instagram_url),
          session_setting = COALESCE(NULLIF(photographer_listing_updates.session_setting, ''), excluded.session_setting),
          package_type = COALESCE(NULLIF(photographer_listing_updates.package_type, ''), excluded.package_type),
          includes_retouched = COALESCE(photographer_listing_updates.includes_retouched, excluded.includes_retouched),
          exact_identity_verified = MAX(photographer_listing_updates.exact_identity_verified, excluded.exact_identity_verified),
          updated_at = CURRENT_TIMESTAMP`)
        .bind(host, row.website, row.email, row.instagram_url, row.session_setting, row.package_type, row.includes_retouched,
          replaceExistingDetails ? row.name : null, replaceExistingDetails ? row.area : null,
          replaceExistingDetails ? row.price : null, replaceExistingDetails ? row.specialty : null,
          replaceExistingDetails ? 1 : 0, action, row.submission_id),
      env.SUBMISSIONS_DB.prepare(`UPDATE photographer_listing_updates SET
          name = COALESCE(NULLIF(?, ''), name),
          area = COALESCE(NULLIF(?, ''), area),
          price = COALESCE(?, price),
          specialty = COALESCE(NULLIF(?, ''), specialty),
          instagram_url = COALESCE(NULLIF(?, ''), instagram_url),
          session_setting = COALESCE(NULLIF(?, ''), session_setting),
          package_type = COALESCE(NULLIF(?, ''), package_type),
          includes_retouched = COALESCE(?, includes_retouched),
          exact_identity_verified = 1,
          updated_at = CURRENT_TIMESTAMP
        WHERE website_host = ? AND ? = 1`)
        .bind(row.name, row.area, row.price, row.specialty, row.instagram_url, row.session_setting,
          row.package_type, row.includes_retouched, host, replaceExistingDetails ? 1 : 0),
    ];
    const results = await env.SUBMISSIONS_DB.batch(statements);
    if (results[0]?.meta?.changes !== 1) return json({ error: 'This application already has a final decision or the link expired.' }, 409);

    const message = action === 'REJECTED'
      ? 'The application was rejected and remains unpublished.'
      : duplicate
        ? `The application was approved. ${replaceExistingDetails ? 'Because the website URL and contact email matched exactly, its new details replaced the existing values.' : 'New information filled missing listing fields.'} No duplicate profile was created.`
        : 'The profile was approved and published to the directory.';
    const title = action === 'REJECTED' ? 'Application rejected' : duplicate ? 'Approved; duplicate not published' : 'Profile approved and published';
    return json({ ok: true, action, publicationStatus, title, message, replayed: false });
  } catch (error) {
    await writeApprovalError(env, error);
    return json({ error: 'The decision could not be saved. The application was not changed; try again or contact Headshot Scout.' }, 500);
  }
}

async function constantTimeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const leftHash = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(left)));
  const rightHash = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(right)));
  let difference = 0;
  for (let index = 0; index < leftHash.length; index += 1) difference |= leftHash[index] ^ rightHash[index];
  return difference === 0;
}

export function isReviewAuthorized(request, env) {
  const authorization = request.headers.get('authorization') || '';
  if (!env.APPROVAL_LINK_ADMIN_KEY || !authorization.startsWith('Bearer ') || authorization.length <= 7) return false;
  return constantTimeEqual(authorization.slice(7), env.APPROVAL_LINK_ADMIN_KEY);
}

export async function reissueApprovalLinks(request, env) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
  if (!env.APPROVAL_LINK_ADMIN_KEY) return json({ error: 'Manual approval-link reissue is not configured.' }, 503);
  if (!await isReviewAuthorized(request, env)) return json({ error: 'Unauthorized.' }, 401);
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return json({ error: 'Invalid request.' }, 415);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 1024) return json({ error: 'Invalid request.' }, 400);
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  const submissionId = String(body?.submissionId || '').trim().toUpperCase();
  if (!/^HS-[A-Z0-9-]{1,80}$/.test(submissionId)) return json({ error: 'Invalid submission ID.' }, 400);

  const row = await env.SUBMISSIONS_DB.prepare(`SELECT * FROM profile_submissions
    WHERE submission_id = ? AND approval_status = 'PENDING' LIMIT 1`).bind(submissionId).first();
  if (!row) return json({ error: 'No pending application matches that submission ID.' }, 404);
  const delivery = await sendApprovalNotification(env, row);
  const status = delivery.sent ? 'sent' : 'failed';
  try {
    await env.SUBMISSIONS_DB.prepare(`UPDATE profile_submissions
      SET notification_status = ?, notification_error = ?, notification_attempted_at = CURRENT_TIMESTAMP,
          approval_notice_sent_at = CASE WHEN ? = 'sent' THEN CURRENT_TIMESTAMP ELSE approval_notice_sent_at END,
          approval_notice_email_id = ?
      WHERE id = ? AND approval_status = 'PENDING'`)
      .bind(status, delivery.sent ? null : clean(delivery.error, 200), status, delivery.emailId || null, row.id).run();
  } catch (error) {
    console.error('Could not update reissued approval notification status:', error?.name || 'Error');
  }
  if (!delivery.sent) return json({ error: 'A new administrator notification could not be sent.' }, 502);
  return json({ ok: true, sent: true, submissionId });
}
