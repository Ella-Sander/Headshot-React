import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import worker from '../src/worker.js';

test('ad eligibility requires Cloudflare US location and no opt-out headers', async () => {
  for (const [country, headers, eligible] of [['US', {}, true], ['US', { 'Sec-GPC': '1' }, false],
    ['US', { DNT: '1' }, false], ['DE', {}, false], [undefined, { 'CF-IPCountry': 'US' }, false]]) {
    const request = new Request('https://headshotscout.com/api/ad-eligibility', { headers });
    if (country) request.cf = { country };
    const response = await worker.fetch(request, {});
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.deepEqual(await response.json(), { eligible });
  }
});

test('canonicalizes existing directory aliases while preserving tracking parameters', async () => {
  const canonical = 'https://headshotscout.com';
  const directory = '/new-york/headshot-photographers/';
  const env = {
    ASSETS: { fetch: async request => {
      const { pathname } = new URL(request.url);
      if (pathname === directory) return new Response(null);
      if (pathname === directory.slice(0, -1)) return new Response(null, { status: 307, headers: { Location: directory } });
      return new Response(null, { status: 404 });
    } },
  };
  for (const alias of [directory.slice(0, -1), directory + 'page/1', directory + 'page/1/']) {
    const res = await worker.fetch(new Request(canonical + alias + '?utm_source=test'), env);
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('Location'), canonical + directory + '?utm_source=test');
  }
  const missing = await worker.fetch(new Request(canonical + '/areas/unknown/headshot-photographers/page/1/'), env);
  assert.equal(missing.status, 404);
});

const originalFetch = globalThis.fetch;
const secrets = { RESEND_API_KEY: 'test-only-secret', RESEND_FROM: 'Headshot Scout <submissions@example.com>' };
const input = {
  name: 'Example Studio',
  website: 'https://example.com',
  email: 'photographer@example.com',
  area: 'Astoria',
  price: '250',
  specialty: 'Actor headshots',
};
const logo = {
  filename: 'studio-logo.png',
  contentType: 'image/png',
  data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/SroAAAAASUVORK5CYII=',
};

function makeDb({ failInsert = false } = {}) {
  const calls = [];
  const statement = (sql, values) => ({
    sql, values,
    async run() {
      calls.push({ sql, values });
      if (sql.includes('INSERT') && failInsert) throw new Error('database unavailable');
      return sql.includes('INSERT') ? { success: true, meta: { changes: 1, last_row_id: 41 } } : { success: true, meta: { changes: 1 } };
    },
  });
  return {
    calls,
    async batch(statements) { return Promise.all(statements.map(item => item.run())); },
    prepare(sql) {
      return {
        bind(...values) {
          return statement(sql, values);
        },
      };
    },
  };
}

function request(body = input) {
  return new Request('https://headshotscout.com/api/profile-submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

afterEach(() => { globalThis.fetch = originalFetch; });

test('saves before sending separate admin notification and photographer confirmation', async () => {
  const db = makeDb();
  const emailRequests = [];
  const savedBeforeEachEmail = [];
  globalThis.fetch = async (url, options) => {
    savedBeforeEachEmail.push(db.calls.some(call => call.sql.includes('INSERT')));
    emailRequests.push({ url, options, email: JSON.parse(options.body) });
    return new Response(JSON.stringify({ id: emailRequests.length === 1 ? 'admin-email-id' : 'confirmation-email-id' }), { status: 200 });
  };

  const response = await worker.fetch(request(), { ...secrets, SUBMISSIONS_DB: db }, {});
  const body = await response.json();
  const insert = db.calls.find(call => call.sql.includes('INSERT'));
  const adminUpdate = db.calls.find(call => call.sql.startsWith('UPDATE') && call.sql.includes('notification_status'));
  const confirmationUpdate = db.calls.find(call => call.sql.startsWith('UPDATE') && call.sql.includes('photographer_confirmation_status'));

  assert.equal(response.status, 201);
  assert.equal(body.ok, true);
  assert.equal(body.saved, true);
  assert.equal(body.confirmation, 'sent');
  assert.match(body.submissionId, /^HS-[0-9A-F-]{36}$/);
  assert.deepEqual(insert.values.slice(1, 8), ['example.com', 'Example Studio', 'https://example.com', 'photographer@example.com', 'Astoria', '250', 'Actor headshots']);
  assert.equal(insert.values[0], body.submissionId);
  assert.deepEqual(adminUpdate.values, ['sent', null, 'sent', 'admin-email-id', 41]);
  assert.deepEqual(confirmationUpdate.values, ['sent', 'confirmation-email-id', 41]);
  assert.equal(emailRequests.length, 2);
  assert.deepEqual(savedBeforeEachEmail, [true, true]);
  const [admin, confirmation] = emailRequests.map(item => item.email);
  assert.equal(emailRequests[0].options.headers.Authorization, `Bearer ${secrets.RESEND_API_KEY}`);
  assert.deepEqual(admin.to, ['headshotscout.support@gmail.com']);
  assert.equal(admin.reply_to, 'headshotscout.support@gmail.com');
  assert.ok(admin.subject.includes(body.submissionId));
  assert.ok(admin.text.includes(`Submission ID: ${body.submissionId}`));
  assert.ok(admin.html.includes('/admin/review?submission=' + body.submissionId));
  assert.deepEqual(confirmation.to, ['photographer@example.com']);
  assert.equal(confirmation.subject, 'We received your Headshot Scout submission!');
  assert.match(confirmation.text, /Thank you for submitting your photography profile to Headshot Scout!/);
  assert.doesNotMatch(confirmation.text, /APPROVED|REJECTED|approval|rejection|internal/i);
  assert.equal('cc' in confirmation, false);
  assert.equal('bcc' in confirmation, false);
  assert.equal(emailRequests[1].options.headers['Idempotency-Key'], `photographer-confirmation/${body.submissionId}`);
  assert.equal(JSON.stringify(body).includes(secrets.RESEND_API_KEY), false);
});

test('photographer receipt succeeds independently when administrator email fails', async () => {
  const db = makeDb();
  const recipients = [];
  let attempt = 0;
  globalThis.fetch = async (url, options) => {
    recipients.push(JSON.parse(options.body).to[0]);
    attempt += 1;
    return attempt === 1 ? new Response('admin mail failed', { status: 503 }) : new Response('{"id":"receipt-ok"}', { status: 200 });
  };
  const response = await worker.fetch(request(), { ...secrets, SUBMISSIONS_DB: db }, {});
  const body = await response.json();
  assert.equal(response.status, 201);
  assert.equal(body.saved, true);
  assert.equal(body.confirmation, 'sent');
  assert.deepEqual(recipients, ['headshotscout.support@gmail.com', 'photographer@example.com']);
});

test('keeps the saved profile and records notification failure when email delivery fails', async () => {
  const db = makeDb();
  globalThis.fetch = async () => new Response('provider error', { status: 503 });

  const response = await worker.fetch(request({ ...input, logo, mediaPermission: true }), { ...secrets, SUBMISSIONS_DB: db }, {});
  const body = await response.json();
  const insert = db.calls.find(call => call.sql.includes('INSERT'));
  const adminUpdate = db.calls.find(call => call.sql.startsWith('UPDATE') && call.sql.includes('notification_status'));
  const confirmationUpdate = db.calls.find(call => call.sql.startsWith('UPDATE') && call.sql.includes('photographer_confirmation_status'));

  assert.equal(response.status, 201);
  assert.equal(body.saved, true);
  assert.equal(body.confirmation, 'failed');
  assert.equal(db.calls.some(call => call.sql.includes('INSERT')), true);
  assert.equal(insert.values[8] instanceof Uint8Array, true);
  assert.equal(adminUpdate.values[0], 'failed');
  assert.equal(adminUpdate.values[4], 41);
  assert.equal(confirmationUpdate.values[0], 'failed');
  assert.equal(confirmationUpdate.values[2], 41);
});

test('requires permission to submit an image', async () => {
  const db = makeDb();
  const response = await worker.fetch(request({ ...input, logo }), { ...secrets, SUBMISSIONS_DB: db }, {});
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /authorize display/);
  assert.equal(db.calls.length, 0);
});

test('stores an optional logo for private review', async () => {
  const db = makeDb();
  let adminEmail;
  globalThis.fetch = async (url, options) => {
    const email = JSON.parse(options.body);
    if (email.to[0] === 'headshotscout.support@gmail.com') adminEmail = { url, options, email };
    return new Response('{"id":"email-logo-test"}', { status: 200 });
  };

  const response = await worker.fetch(request({ ...input, logo, mediaPermission: true }), { ...secrets, SUBMISSIONS_DB: db }, {});
  const insert = db.calls.find(call => call.sql.includes('INSERT'));

  assert.equal(response.status, 201);
  assert.equal(insert.values[8] instanceof Uint8Array, true);
  assert.equal(insert.values[9], 'image/png');
  assert.equal(insert.values[10], 'studio-logo.png');
  assert.equal(adminEmail.email.attachments, undefined);
});



test('rejects a logo whose declared format does not match its image bytes', async () => {
  const db = makeDb();
  let emailAttempted = false;
  globalThis.fetch = async () => { emailAttempted = true; return new Response('{}'); };

  const response = await worker.fetch(request({ ...input, logo: { ...logo, contentType: 'image/webp' } }), { ...secrets, SUBMISSIONS_DB: db }, {});
  assert.equal(response.status, 400);
  assert.equal(db.calls.length, 0);
  assert.equal(emailAttempted, false);
});

test('does not send email or report success when saving fails', async () => {
  const db = makeDb({ failInsert: true });
  let emailAttempted = false;
  globalThis.fetch = async () => { emailAttempted = true; return new Response('{}'); };

  const response = await worker.fetch(request(), { ...secrets, SUBMISSIONS_DB: db }, {});
  const body = await response.json();

  assert.equal(response.status, 503);
  assert.equal(body.saved, undefined);
  assert.equal(emailAttempted, false);
  assert.equal(db.calls.some(call => call.sql.includes('UPDATE')), false);
});

test('rejects requests when required fields are invalid before saving', async () => {
  const db = makeDb();
  const response = await worker.fetch(request({ ...input, website: 'javascript:alert(1)' }), { ...secrets, SUBMISSIONS_DB: db }, {});
  assert.equal(response.status, 400);
  assert.equal(db.calls.length, 0);
});

test('public research endpoint returns source-backed evidence without submission records', async () => {
  const rows = [{
    website_host: 'yellowbellyphoto.com',
    research_kind: 'pricing',
    entity_key: 'starting-price',
    metric_key: 'price',
    metric_value: '495',
    source_url: 'https://www.yellowbellyphoto.com/new-york/packages',
    verified_at: '2026-11-07',
    status: 'verified',
    note: null,
  }];
  const db = {
    prepare(sql) {
      assert.match(sql, /FROM photographer_research_evidence/);
      assert.doesNotMatch(sql, /profile_submissions/);
      return { async all() { return { results: rows }; } };
    },
  };
  const response = await worker.fetch(new Request('https://headshotscout.com/api/photographer-research'), { SUBMISSIONS_DB: db }, {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), rows);
});
