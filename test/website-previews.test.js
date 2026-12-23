import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import worker from '../src/worker.js';
import { previewUrl } from '../src/website-preview-url.js';
import { refreshWebsitePreviews } from '../src/website-previews.js';

test('preview URLs resolve against the final page and reject unsupported targets', () => {
  assert.equal(previewUrl('../share.jpg#ignored', 'https://studio.example/work/nyc/'), 'https://studio.example/work/share.jpg');
  for (const url of ['file:///preview.jpg', 'https://127.0.0.1/', 'https://[::1]/', 'https://private.local/', 'https://studio.example:8080/', 'https://user@studio.example/']) {
    assert.equal(previewUrl(url), null, url);
  }
});

test('backfill resumes by website URL and the public endpoint reads cached results', async () => {
  const sqlite = new DatabaseSync(':memory:');
  try {
    sqlite.exec(`CREATE TABLE profile_submissions (website, website_host, logo_filename, approval_status, publication_status, slug, submission_id);
      CREATE TABLE submission_portfolio_photos (website_host, submission_id);`);
    sqlite.exec(readFileSync(new URL('../migrations/0009_website_previews.sql', import.meta.url), 'utf8'));
    const insert = sqlite.prepare("INSERT INTO profile_submissions VALUES (?, 'studio.example', ?, 'APPROVED', 'PUBLISHED', 'studio', ?)");
    insert.run('https://studio.example/first', null, 'first');
    insert.run('https://studio.example/second', 'logo.png', 'second');
    const db = {
      prepare(sql) {
        const statement = sqlite.prepare(sql);
        const query = (...args) => ({
          all: async () => ({ results: statement.all(...args) }),
          first: async () => statement.get(...args),
          run: async () => statement.run(...args),
        });
        return { ...query(), bind: query };
      },
    };
    const calls = [];
    const discover = async url => {
      calls.push(url);
      return url === 'https://studio.example/first' ? 'https://studio.example/share.jpg' : null;
    };
    await refreshWebsitePreviews(db, 1, discover);
    assert.equal(calls.length, 8);
    assert.equal(calls[0], 'https://studio.example/first');
    await refreshWebsitePreviews(db, 2, discover);
    assert.equal(calls.length, 16);
    assert.equal(new Set(calls).size, 16);
    assert.equal(calls[1], 'https://studio.example/second');

    sqlite.exec("UPDATE profile_submissions SET website = 'https://studio.example/changed' WHERE submission_id = 'first'");
    await refreshWebsitePreviews(db, 3, discover);
    assert.equal(calls[16], 'https://studio.example/changed');
    const response = await worker.fetch(new Request('https://headshotscout.com/api/website-previews'), { SUBMISSIONS_DB: db });
    assert.deepEqual(await response.json(), { 'https://studio.example/first': 'https://studio.example/share.jpg' });
    assert.equal(calls.length, 24);
  } finally {
    sqlite.close();
  }
});
