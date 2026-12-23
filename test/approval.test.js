import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, test } from 'node:test';
import worker from '../src/worker.js';
import { BUSINESS_EMAIL, issueApprovalTokens } from '../src/approval-workflow.js';

const originalFetch = globalThis.fetch;
const approvalAdminKey = 'test-only-approval-link-admin-key';
const validProfile = {
  name: 'Example Headshots',
  website: 'https://example-photographer.test/',
  email: 'studio@example-photographer.test',
  area: 'Astoria',
  price: '250',
  specialty: 'Actor, corporate and LinkedIn headshots',
};

class LocalD1 {
  constructor() {
    this.sqlite = new DatabaseSync(':memory:');
    for (const migration of [
      'migrations/0001_create_profile_submissions.sql',
      'migrations/0002_add_profile_submission_logos.sql',
      'migrations/0003_email_approval_workflow.sql',
      'migrations/0004_photographer_confirmation_email.sql',
      'migrations/0005_secure_approval_action_tokens.sql',
      'migrations/0006_submission_details_and_photos.sql',
      'migrations/0007_verified_duplicate_overrides.sql',
      'migrations/0010_submission_media_permission.sql',
    ]) this.sqlite.exec(readFileSync(new URL(`../${migration}`, import.meta.url), 'utf8'));
    this.failNextBatch = false;
  }

  prepare(sql) {
    let values = [];
    const db = this;
    return {
      bind(...args) { values = args; return this; },
      run() {
        const result = db.sqlite.prepare(sql).run(...values);
        return { success: true, meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid || 0) } };
      },
      first() { return db.sqlite.prepare(sql).get(...values) || null; },
      all() { return { results: db.sqlite.prepare(sql).all(...values) }; },
    };
  }

  batch(statements) {
    if (this.failNextBatch) {
      this.failNextBatch = false;
      throw new Error('database unavailable');
    }
    this.sqlite.exec('BEGIN');
    try {
      const results = statements.map(statement => statement.run());
      this.sqlite.exec('COMMIT');
      return results;
    } catch (error) {
      this.sqlite.exec('ROLLBACK');
      throw error;
    }
  }
}

function makeContext() {
  const db = new LocalD1();
  const emails = [];
  globalThis.fetch = async (url, options = {}) => {
    assert.equal(String(url), 'https://api.resend.com/emails');
    const email = JSON.parse(options.body);
    emails.push({ email, headers: options.headers });
    return new Response(JSON.stringify({ id: `mail-${emails.length}` }), { status: 200 });
  };
  const env = {
    SUBMISSIONS_DB: db,
    RESEND_API_KEY: 'test-only-resend-key',
    RESEND_FROM: 'Headshot Scout <notices@headshotscout.com>',
    APPROVAL_LINK_ADMIN_KEY: approvalAdminKey,
    ASSETS: { fetch: async () => new Response('<?xml version="1.0"?><urlset></urlset>', { headers: { 'Content-Type': 'application/xml' } }) },
  };
  return { db, env, emails };
}

function formRequest(profile = validProfile) {
  return new Request('https://headshotscout.com/api/profile-submissions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profile),
  });
}

async function createSubmission(ctx, profile = validProfile) {
  const response = await worker.fetch(formRequest(profile), ctx.env, {});
  const body = await response.json();
  assert.equal(response.status, 201);
  return body;
}

async function approveSubmission(ctx, submissionId) {
  const adminEmail = ctx.emails.at(-2).email;
  const links = await legacyLinks(ctx, adminEmail);
  const response = await worker.fetch(decisionRequest(links.approve.action, links.approve.token), ctx.env, {});
  assert.equal(response.status, 200);
  return response.json();
}

async function legacyLinks(ctx, email) {
  const id = email.headers['X-Headshot-Submission-ID'];
  const tokens = await issueApprovalTokens(ctx.db, id);
  return {
    approve: { action: 'APPROVED', token: tokens.approveToken },
    reject: { action: 'REJECTED', token: tokens.rejectToken },
  };
}

function decisionRequest(action, token, { origin = 'https://headshotscout.com', method = 'POST' } = {}) {
  return new Request('https://headshotscout.com/api/admin/approval-decision', {
    method,
    headers: { Origin: origin, Authorization: 'Bearer ' + approvalAdminKey, 'Content-Type': 'application/json' },
    ...(method === 'POST' ? { body: JSON.stringify({ action, token }) } : {}),
  });
}

async function savedRow(ctx, submissionId) {
  return ctx.db.prepare('SELECT * FROM profile_submissions WHERE submission_id = ?').bind(submissionId).first();
}

afterEach(() => { globalThis.fetch = originalFetch; });

test('private editor previews unsaved edits and publishes them with the approval', async () => {
  const ctx = makeContext();
  const photo = {
    filename: 'headshot.png', contentType: 'image/png',
    data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/kQ0AAAAASUVORK5CYII=',
  };
  const { submissionId } = await createSubmission(ctx, { ...validProfile, mediaPermission: true, portfolioPhotos: [photo] });
  const endpoint = 'https://headshotscout.com/api/admin/review';
  const headers = { Authorization: 'Bearer ' + approvalAdminKey };
  const unauthenticated = await worker.fetch(new Request(endpoint + '?submission=' + submissionId), ctx.env);
  assert.equal(unauthenticated.status, 401);
  const queue = await (await worker.fetch(new Request(endpoint, { headers }), ctx.env)).json();
  assert.equal(queue[0].submission_id, submissionId);
  const row = await (await worker.fetch(new Request(endpoint + '?submission=' + submissionId, { headers }), ctx.env)).json();
  const imageUrl = endpoint + '-image?submission=' + submissionId + '&photo=' + row.photos[0].id;
  assert.equal((await worker.fetch(new Request(imageUrl), ctx.env)).status, 401);
  const image = await worker.fetch(new Request(imageUrl, { headers }), ctx.env);
  assert.equal(image.status, 200);
  assert.deepEqual(new Uint8Array(await image.arrayBuffer()), new Uint8Array(Buffer.from(photo.data, 'base64')));
  const edits = { name: 'Edited Studio', area: 'Midtown', price: '325', specialty: 'We specialize in actor headshots.' };
  const decision = (action, reason) => worker.fetch(new Request(endpoint, {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/json', Origin: 'https://headshotscout.com' },
    body: JSON.stringify({ action, submissionId, edits, reason }),
  }), ctx.env);
  const preview = await decision('PREVIEW');
  assert.equal(preview.status, 200);
  assert.deepEqual((await preview.json()).specialties, ['Actor headshots']);
  assert.equal((await savedRow(ctx, submissionId)).name, validProfile.name);
  const note = 'Please confirm your public pricing page.';
  assert.equal((await decision('REQUEST_CHANGES', note)).status, 200);
  assert.deepEqual(ctx.emails.at(-1).email.to, [validProfile.email]);
  assert.match(ctx.emails.at(-1).email.text, /confirm your public pricing/);
  assert.equal((await savedRow(ctx, submissionId)).approval_status, 'PENDING');
  assert.equal((await decision('APPROVED')).status, 200);
  const published = await savedRow(ctx, submissionId);
  assert.equal(published.publication_status, 'PUBLISHED');
  assert.equal(published.name, edits.name);
  assert.equal(published.specialty, edits.specialty);
  assert.equal((await decision('REJECTED', 'Duplicate request')).status, 409);
});

test('editor rejection requires a reason, records it, and sends no email', async () => {
  const ctx = makeContext();
  const { submissionId } = await createSubmission(ctx);
  const decide = reason => worker.fetch(new Request('https://headshotscout.com/api/admin/review', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + approvalAdminKey, 'Content-Type': 'application/json', Origin: 'https://headshotscout.com' },
    body: JSON.stringify({ action: 'REJECTED', submissionId, reason }),
  }), ctx.env);
  assert.equal((await decide('')).status, 422);
  assert.equal((await decide('The submitted site does not list photography services.')).status, 200);
  assert.equal((await savedRow(ctx, submissionId)).approval_status, 'REJECTED');
  const audit = ctx.db.prepare('SELECT detail FROM approval_audit_events WHERE submission_id = ? AND command = ?')
    .bind(submissionId, 'REJECTED').first();
  assert.match(audit.detail, /does not list photography/);
  assert.equal(ctx.emails.length, 2);
});

test('admin notification links to the private editor and photographer confirmation stays separate', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const [admin, photographer] = ctx.emails.map(item => item.email);

  assert.equal(submitted.saved, true);
  assert.equal(submitted.confirmation, 'sent');
  assert.deepEqual(admin.to, [BUSINESS_EMAIL]);
  assert.equal(admin.reply_to, BUSINESS_EMAIL);
  assert.ok(admin.text.includes('/admin/review?submission=' + submitted.submissionId));
  assert.doesNotMatch(admin.text, /action=|token=|example-photographer.test/);
  assert.equal(admin.attachments, undefined);
  assert.deepEqual(photographer.to, [validProfile.email]);
  assert.equal(photographer.subject, 'We received your Headshot Scout submission!');
  assert.doesNotMatch(photographer.text, /APPROVED|REJECTED|approval|rejection/i);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_action_tokens WHERE submission_id = ?').bind(submitted.submissionId).first().count, 0);
});

test('GET decision page and GET decision endpoint never change application status', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const redirect = await worker.fetch(new Request('https://headshotscout.com/admin/decision'), ctx.env, {});
  assert.equal(redirect.status, 302);
  const page = await worker.fetch(new Request(redirect.headers.get('Location')), ctx.env, {});
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('Cache-Control'), 'no-store');
  assert.equal((await page.text()).includes(links.approve.token), false);
  const getDecision = await worker.fetch(decisionRequest('APPROVED', links.approve.token, { method: 'GET' }), ctx.env, {});
  assert.equal(getDecision.status, 405);
  assert.equal((await savedRow(ctx, submitted.submissionId)).approval_status, 'PENDING');
});

test('valid approval token publishes once, writes an audit record, and updates the dynamic directory and sitemap', async () => {
  const ctx = makeContext();
  const specialty = 'Alix Schwartz specializes in actor headshots and portraits. Each session is personalized with direction for actors selecting commercial and theatrical looks.';
  const submitted = await createSubmission(ctx, { ...validProfile, specialty });
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const mailCount = ctx.emails.length;
  const response = await worker.fetch(decisionRequest(links.approve.action, links.approve.token), ctx.env, {});
  const body = await response.json();
  const row = await savedRow(ctx, submitted.submissionId);

  assert.equal(response.status, 200);
  assert.equal(body.publicationStatus, 'PUBLISHED');
  assert.equal(row.approval_status, 'APPROVED');
  assert.equal(row.publication_status, 'PUBLISHED');
  assert.ok(row.slug);
  assert.ok(row.approved_at);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_audit_events WHERE submission_id = ? AND command = ?').bind(submitted.submissionId, 'APPROVED').first().count, 1);
  assert.equal(ctx.emails.length, mailCount, 'a decision must not send an approval email to the photographer');

  const directory = await (await worker.fetch(new Request('https://headshotscout.com/api/photographers'), ctx.env, {})).json();
  const listing = directory.find(profile => profile.submissionId === submitted.submissionId && profile.slug === row.slug);
  assert.deepEqual(listing.specialties, ['Actor headshots']);
  assert.equal(listing.description, specialty);
  assert.equal(listing.subtitle, 'NYC headshot photographer');
  const sitemap = await (await worker.fetch(new Request('https://headshotscout.com/sitemap.xml'), ctx.env, {})).text();
  assert.ok(sitemap.includes(`/new-york/headshot-photographers/${row.slug}/`));
  const profileUrl = `https://headshotscout.com/new-york/headshot-photographers/${row.slug}/`;
  const profile = await worker.fetch(new Request(profileUrl), ctx.env);
  assert.equal(profile.status, 200);
  const html = await profile.text();
  assert.ok(html.includes(specialty));
  assert.ok(html.includes(`<link rel="canonical" href="${profileUrl}">`));
  assert.ok(html.includes(`<meta property="og:url" content="${profileUrl}">`));
  assert.ok(html.includes('<meta property="og:image" content="https://headshotscout.com/headshot-scout-share.png">'));
  const alias = await worker.fetch(new Request(profileUrl.slice(0, -1) + '?q=actor'), ctx.env);
  assert.equal(alias.status, 301);
  assert.equal(alias.headers.get('Location'), profileUrl + '?q=actor');
});

test('directory query variants are noindex while canonical pagination remains indexable', async () => {
  const env = { ASSETS: { fetch: async () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }) } };
  const page = '/new-york/headshot-photographers/page/2/';
  for (const url of ['/?q=actor', page + '?sort=price', '/areas/chelsea/headshot-photographers/?specialty=business']) {
    const response = await worker.fetch(new Request('https://headshotscout.com' + url), env);
    assert.equal(response.headers.get('X-Robots-Tag'), 'noindex, follow');
  }
  for (const url of [page, page + '?utm_source=example']) {
    const response = await worker.fetch(new Request('https://headshotscout.com' + url), env);
    assert.equal(response.headers.get('X-Robots-Tag'), null);
  }
  const alias = await worker.fetch(new Request('http://www.headshotscout.com' + page + '?q=actor%20headshots'), env);
  assert.equal(alias.status, 301);
  assert.equal(alias.headers.get('Location'), 'https://headshotscout.com' + page + '?q=actor%20headshots');
});





test('valid rejection updates internal status only and does not publish or email the photographer', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const mailCount = ctx.emails.length;
  const response = await worker.fetch(decisionRequest(links.reject.action, links.reject.token), ctx.env, {});
  const row = await savedRow(ctx, submitted.submissionId);

  assert.equal(response.status, 200);
  assert.equal(row.approval_status, 'REJECTED');
  assert.equal(row.publication_status, 'NOT_PUBLISHED');
  assert.equal(row.slug, null);
  assert.equal(ctx.emails.length, mailCount);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_audit_events WHERE submission_id = ? AND command = ?').bind(submitted.submissionId, 'REJECTED').first().count, 1);
});

test('invalid token and wrong action cannot change a pending application', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const invalid = await worker.fetch(decisionRequest('APPROVED', 'A'.repeat(43)), ctx.env, {});
  const wrongAction = await worker.fetch(decisionRequest('REJECTED', links.approve.token), ctx.env, {});
  assert.equal(invalid.status, 404);
  assert.equal(wrongAction.status, 404);
  assert.equal((await savedRow(ctx, submitted.submissionId)).approval_status, 'PENDING');
});

test('expired token is recorded as expired and cannot act', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const hash = createHash('sha256').update(links.approve.token).digest('hex');
  ctx.db.prepare('UPDATE approval_action_tokens SET expires_at = ? WHERE token_hash = ?').bind(Math.floor(Date.now() / 1000) - 1, hash).run();
  const response = await worker.fetch(decisionRequest('APPROVED', links.approve.token), ctx.env, {});
  const token = ctx.db.prepare('SELECT used_at, decision_result FROM approval_action_tokens WHERE token_hash = ?').bind(hash).first();
  assert.equal(response.status, 410);
  assert.ok(token.used_at);
  assert.equal(token.decision_result, 'EXPIRED');
  assert.equal((await savedRow(ctx, submitted.submissionId)).approval_status, 'PENDING');
});

test('reused token and tokens for finalized applications cannot make another decision', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const first = await worker.fetch(decisionRequest('APPROVED', links.approve.token), ctx.env, {});
  const replay = await worker.fetch(decisionRequest('APPROVED', links.approve.token), ctx.env, {});
  const secondToken = await worker.fetch(decisionRequest('REJECTED', links.reject.token), ctx.env, {});
  const replayBody = await replay.json();
  assert.equal(first.status, 200);
  assert.equal(replay.status, 200);
  assert.equal(replayBody.replayed, true);
  assert.equal(secondToken.status, 409);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_audit_events WHERE submission_id = ? AND approval_token_hash IS NOT NULL').bind(submitted.submissionId).first().count, 1);
});

test('an unused approval token cannot overwrite an already rejected application', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  ctx.db.prepare(`UPDATE profile_submissions SET approval_status = 'REJECTED', publication_status = 'NOT_PUBLISHED'
    WHERE submission_id = ?`).bind(submitted.submissionId).run();
  const response = await worker.fetch(decisionRequest('APPROVED', links.approve.token), ctx.env, {});
  assert.equal(response.status, 409);
  const row = await savedRow(ctx, submitted.submissionId);
  assert.equal(row.approval_status, 'REJECTED');
  assert.equal(row.publication_status, 'NOT_PUBLISHED');
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_audit_events WHERE submission_id = ? AND approval_token_hash IS NOT NULL').bind(submitted.submissionId).first().count, 0);
});

test('cross-origin requests are rejected and do not consume tokens', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const response = await worker.fetch(decisionRequest('APPROVED', links.approve.token, { origin: 'https://attacker.example' }), ctx.env, {});
  assert.equal(response.status, 403);
  assert.equal((await savedRow(ctx, submitted.submissionId)).approval_status, 'PENDING');
});

test('duplicate website approval is audited but does not create a duplicate public profile', async () => {
  const ctx = makeContext();
  const duplicateProfile = { ...validProfile, website: 'https://www.nycheadshotstudio.com/rates' };
  const submitted = await createSubmission(ctx, duplicateProfile);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const response = await worker.fetch(decisionRequest('APPROVED', links.approve.token), ctx.env, {});
  const row = await savedRow(ctx, submitted.submissionId);
  assert.equal(response.status, 200);
  assert.equal(row.approval_status, 'APPROVED');
  assert.equal(row.publication_status, 'DUPLICATE');
  assert.equal(row.slug, null);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM profile_submissions WHERE publication_status = ?').bind('PUBLISHED').first().count, 0);
});

test('approved duplicate merges optional details and photos into its existing listing', async () => {
  const ctx = makeContext();
  const photo = {
    filename: 'portfolio.png', contentType: 'image/png',
    data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/SroAAAAASUVORK5CYII=',
  };
  const submitted = await createSubmission(ctx, {
    ...validProfile,
    website: 'https://www.nycheadshotstudio.com/rates',
    instagram: '@portrait.studio',
    sessionSetting: 'Studio',
    packageType: 'Actor, Corporate',
    includesRetouched: 'yes',
    mediaPermission: true, portfolioPhotos: [photo, { ...photo, filename: 'portfolio-2.png' }],
  });
  assert.equal(ctx.emails[0].email.attachments, undefined);
  assert.doesNotMatch(ctx.emails[0].email.text, /Package type/);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  const savedSubmission = await savedRow(ctx, submitted.submissionId);
  assert.equal(savedSubmission.instagram_url, 'https://www.instagram.com/portrait.studio/');
  assert.equal(savedSubmission.session_setting, 'Studio');
  assert.equal(savedSubmission.package_type, 'Actor, Corporate');
  assert.equal(savedSubmission.includes_retouched, 1);
  const response = await worker.fetch(decisionRequest(links.approve.action, links.approve.token), ctx.env, {});
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.publicationStatus, 'DUPLICATE');
  assert.match(body.message, /filled missing listing fields/);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM profile_submissions WHERE publication_status = ?').bind('PUBLISHED').first().count, 0);
  const update = ctx.db.prepare('SELECT * FROM photographer_listing_updates WHERE website_host = ?').bind('nycheadshotstudio.com').first();
  assert.equal(update.instagram_url, 'https://www.instagram.com/portrait.studio/');
  assert.equal(update.session_setting, 'Studio');
  assert.equal(update.package_type, 'Actor, Corporate');
  assert.equal(update.includes_retouched, 1);
  const changes = await (await worker.fetch(new Request('https://headshotscout.com/api/photographer-updates'), ctx.env, {})).json();
  assert.equal(changes['nycheadshotstudio.com'].packageTypes.includes('Actor'), true);
  assert.equal(changes['nycheadshotstudio.com'].portfolioImages.length, 2);
  const photoResponse = await worker.fetch(new Request(`https://headshotscout.com${changes['nycheadshotstudio.com'].portfolioImages[0].url}`), ctx.env, {});
  assert.equal(photoResponse.status, 200);
  assert.equal(photoResponse.headers.get('content-type'), 'image/png');
  assert.equal((await photoResponse.arrayBuffer()).byteLength > 8, true);
});

test('exact website and email match allow approved duplicate details to replace existing values', async () => {
  const ctx = makeContext();
  const website = 'https://www.nycheadshotstudio.com/rates';
  const first = await createSubmission(ctx, {
    ...validProfile, website, instagram: '@old.studio', sessionSetting: 'Studio',
    packageType: 'Actor', includesRetouched: 'yes', specialty: 'Actor headshots',
  });
  await approveSubmission(ctx, first.submissionId);

  const second = await createSubmission(ctx, {
    ...validProfile, name: 'Updated Studio', website, area: 'Brooklyn', price: '500',
    specialty: 'Corporate portraits', instagram: '@new.studio', sessionSetting: 'On-location',
    packageType: 'Corporate', includesRetouched: 'no',
  });
  const result = await approveSubmission(ctx, second.submissionId);
  assert.match(result.message, /matched exactly/);
  const update = ctx.db.prepare('SELECT * FROM photographer_listing_updates WHERE website_host = ?').bind('nycheadshotstudio.com').first();
  assert.equal(update.identity_website, website);
  assert.equal(update.identity_email, validProfile.email);
  assert.equal(update.exact_identity_verified, 1);
  assert.equal(update.name, 'Updated Studio');
  assert.equal(update.area, 'Brooklyn');
  assert.equal(update.price, '500');
  assert.equal(update.specialty, 'Corporate portraits');
  assert.equal(update.instagram_url, 'https://www.instagram.com/new.studio/');
  assert.equal(update.session_setting, 'On-location');
  assert.equal(update.package_type, 'Corporate');
  assert.equal(update.includes_retouched, 0);
  const updates = await (await worker.fetch(new Request('https://headshotscout.com/api/photographer-updates'), ctx.env, {})).json();
  assert.equal(updates['nycheadshotstudio.com'].replaceExisting, true);
  assert.deepEqual(updates['nycheadshotstudio.com'].specialties, ['Corporate portraits']);
});

test('a duplicate with a different website URL or email cannot replace existing details', async () => {
  for (const mismatch of [
    { email: 'different@example.com' },
    { website: 'https://www.nycheadshotstudio.com/contact' },
  ]) {
    const ctx = makeContext();
    const website = 'https://www.nycheadshotstudio.com/rates';
    const first = await createSubmission(ctx, {
      ...validProfile, website, instagram: '@old.studio', sessionSetting: 'Studio',
      packageType: 'Actor', includesRetouched: 'yes', specialty: 'Actor headshots',
    });
    await approveSubmission(ctx, first.submissionId);
    const second = await createSubmission(ctx, {
      ...validProfile, name: 'Unauthorized Change', website, area: 'Brooklyn', price: '500',
      specialty: 'Corporate portraits', instagram: '@new.studio', sessionSetting: 'On-location',
      packageType: 'Corporate', includesRetouched: 'no', ...mismatch,
    });
    const result = await approveSubmission(ctx, second.submissionId);
    assert.match(result.message, /filled missing listing fields/);
    const update = ctx.db.prepare('SELECT * FROM photographer_listing_updates WHERE website_host = ?').bind('nycheadshotstudio.com').first();
    assert.equal(update.exact_identity_verified, 0);
    assert.equal(update.name, null);
    assert.equal(update.area, null);
    assert.equal(update.specialty, null);
    assert.equal(update.instagram_url, 'https://www.instagram.com/old.studio/');
    assert.equal(update.session_setting, 'Studio');
    assert.equal(update.package_type, 'Actor');
    assert.equal(update.includes_retouched, 1);
  }
});

test('D1 failure rolls back status, token use, and audit so the decision can be retried', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  ctx.db.failNextBatch = true;
  const response = await worker.fetch(decisionRequest('APPROVED', links.approve.token), ctx.env, {});
  const hash = createHash('sha256').update(links.approve.token).digest('hex');
  const token = ctx.db.prepare('SELECT used_at, decision_result FROM approval_action_tokens WHERE token_hash = ?').bind(hash).first();
  assert.equal(response.status, 500);
  assert.equal((await savedRow(ctx, submitted.submissionId)).approval_status, 'PENDING');
  assert.equal(token.used_at, null);
  assert.equal(token.decision_result, null);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_audit_events WHERE submission_id = ? AND approval_token_hash IS NOT NULL').bind(submitted.submissionId).first().count, 0);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_processing_errors WHERE stage = ?').bind('secure_approval_decision').first().count, 1);
});

test('publication constraint failure does not consume token or falsely report approval', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const links = await legacyLinks(ctx, ctx.emails[0].email);
  ctx.db.sqlite.exec(`CREATE TRIGGER fail_profile_publication BEFORE UPDATE ON profile_submissions
    WHEN NEW.publication_status = 'PUBLISHED' BEGIN SELECT RAISE(ABORT, 'publication failed'); END`);
  const response = await worker.fetch(decisionRequest('APPROVED', links.approve.token), ctx.env, {});
  const hash = createHash('sha256').update(links.approve.token).digest('hex');
  const token = ctx.db.prepare('SELECT used_at FROM approval_action_tokens WHERE token_hash = ?').bind(hash).first();
  assert.equal(response.status, 500);
  assert.equal((await savedRow(ctx, submitted.submissionId)).approval_status, 'PENDING');
  assert.equal(token.used_at, null);
});

test('manual review reminder requires the admin key', async () => {
  const ctx = makeContext();
  const submitted = await createSubmission(ctx);
  const before = ctx.emails.length;
  const noAuth = await worker.fetch(new Request('https://headshotscout.com/api/admin/approval-links', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ submissionId: submitted.submissionId }),
  }), ctx.env, {});
  assert.equal(noAuth.status, 401);
  assert.equal(ctx.emails.length, before);

  const response = await worker.fetch(new Request('https://headshotscout.com/api/admin/approval-links', {
    method: 'POST', headers: { Authorization: `Bearer ${approvalAdminKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ submissionId: submitted.submissionId }),
  }), ctx.env, {});
  assert.equal(response.status, 200);
  assert.equal(ctx.emails.length, before + 1);
  assert.equal(ctx.emails.at(-1).email.to[0], BUSINESS_EMAIL);
  assert.ok(ctx.emails.at(-1).email.text.includes('/admin/review?submission=' + submitted.submissionId));
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_action_tokens WHERE submission_id = ?').bind(submitted.submissionId).first().count, 0);
  assert.equal((await savedRow(ctx, submitted.submissionId)).approval_status, 'PENDING');
});

test('missing token links are not created or sent automatically for existing pending rows', async () => {
  const ctx = makeContext();
  const insert = ctx.db.prepare(`INSERT INTO profile_submissions
    (submission_id, approval_status, publication_status, name, website, email, area, specialty)
    VALUES ('HS-LEGACY-PENDING', 'PENDING', 'NOT_PUBLISHED', ?, ?, ?, ?, ?)`)
    .bind(validProfile.name, validProfile.website, validProfile.email, validProfile.area, validProfile.specialty).run();
  assert.ok(insert.success);
  assert.equal(ctx.emails.length, 0);
  assert.equal(ctx.db.prepare('SELECT COUNT(*) AS count FROM approval_action_tokens WHERE submission_id = ?').bind('HS-LEGACY-PENDING').first().count, 0);
});

