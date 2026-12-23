import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choose, config, mount, parsePreference } from '../public/placements.js';
import { priceReport } from '../src/pricing-report.js';
import { photographers } from '../src/data/photographers.js';

test('placements fail closed and require matching context, frequency and account settings', () => {
  const path = '/guides/actor-headshots/';
  const settings = {
    placements: { [path]: { id: 'actor', network: 'adsense', frequency: 1 } },
    networks: { adsense: { enabled: false, slots: {} }, infolinks: {} },
    affiliates: { enabled: false, offers: [] },
  };
  assert.equal(choose(config, '/privacy/'), undefined);
  for (const route of Object.keys(settings.placements)) assert.equal(choose(settings, route, 0), undefined);
  settings.networks.adsense.enabled = true;
  settings.affiliates.enabled = true;
  const item = { placements: ['actor'], category: 'lighting', label: 'Test', url: 'javascript:void(0)' };
  settings.affiliates.offers.push(item);
  assert.equal(choose(settings, path), undefined);
  item.url = 'https://example.invalid/';
  assert.equal(choose(settings, path).affiliate, item);
  assert.equal(choose(settings, path).provider, null);
  assert.equal(choose(settings, '/guides/nyc-headshot-prices/'), undefined);
  settings.placements[path].frequency = 0.5;
  assert.equal(choose(settings, path, 0.5), undefined);
  settings.placements[path].network = 'infolinks';
  Object.assign(settings.networks.infolinks, { enabled: true, pid: 'test', wsid: 'test' });
  assert.equal(choose(settings, path, 0).provider, null);
  Object.assign(settings.networks.infolinks, { pid: 3450977, wsid: 0 });
  assert.equal(choose(settings, path, 0).provider, settings.networks.infolinks);
});

test('Infolinks needs consent and sets both globals before loading once', t => {
  const choice = { network: 'infolinks', id: 'actor', provider: { pid: 3450977, wsid: 0 } };
  const scripts = [];
  globalThis.window = {};
  globalThis.document = {
    getElementById: () => ({ childNodes: [] }),
    querySelector: () => scripts[0],
    createElement: () => ({}),
    head: { append(script) {
      assert.equal(window.infolinks_pid, 3450977);
      assert.equal(window.infolinks_wsid, 0);
      scripts.push(script.src);
    } },
  };
  t.after(() => { delete globalThis.window; delete globalThis.document; });
  mount(choice);
  assert.equal(scripts.length, 0);
  mount(choice, { infolinks: true });
  mount(choice, { infolinks: true });
  assert.deepEqual(scripts, ['https://resources.infolinks.com/js/infolinks_main.js']);
});

test('consent requires a current, explicit boolean decision', () => {
  const now = Date.now();
  for (const raw of [null, '{', '{}', JSON.stringify({ allowed: 'true', time: now }),
    JSON.stringify({ allowed: true, time: now + 1 }),
    JSON.stringify({ allowed: true, time: now - 180 * 86400000 })]) {
    assert.equal(parsePreference(raw, now), null);
  }
  for (const allowed of [true, false]) {
    assert.deepEqual(parsePreference(JSON.stringify({ allowed, time: now }), now), { allowed, time: now });
  }
});

test('sample distribution, average and date disappear or refresh on expiry', () => {
  const html = priceReport(photographers, [], Date.parse('2026-12-23'));
  assert.ok(html.includes('$489.45 average'));
  assert.ok(html.includes('Under $300 — 5'));
  assert.ok(html.includes('Calculated 2026-12-23'));
  assert.doesNotMatch(priceReport(photographers, [], Date.parse('2027-06-01')), /average|Under \$300/);
});

test('pricing tags rotate only among individually accepted vendors', () => {
  const path = '/guides/nyc-headshot-prices/';
  assert.equal(choose(config, path, 0, { abscloud: true }), undefined);
  const settings = { ...config, networks: { ...config.networks, abscloud: { ...config.networks.abscloud, enabled: true } } };
  assert.equal(choose(config, path, 0, { infolinks: true }), undefined);
  for (const network of ['abscloud', 'bauval']) {
    for (const random of [0, 0.99]) {
      assert.equal(choose(settings, path, random, { [network]: true }).network, network);
    }
  }
  const both = { abscloud: true, bauval: true };
  assert.equal(choose(settings, path, 0, both).network, 'abscloud');
  assert.equal(choose(config, path, 0.99, both).network, 'bauval');
});
