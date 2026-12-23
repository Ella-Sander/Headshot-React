import assert from 'node:assert/strict';
import { test } from 'node:test';
import { priceReport, priceSample } from '../src/pricing-report.js';
import { photographers } from '../src/data/photographers.js';

test('pricing report compares documented session rates and suppresses sparse estimates', () => {
  const now = Date.parse('2026-12-09');
  const sample = priceSample(photographers, [], now);
  assert.equal(sample.length, 11);
  assert.deepEqual([sample[0].amount, sample.at(-1).amount], [99, 1695]);
  assert.match(priceReport(photographers, [], now), /\$350\.00 median/);
  assert.match(priceReport(photographers, [], now), /Too few records for a group estimate/);
  assert.equal(priceSample(photographers, [], Date.parse('2027-04-15')).length, 0);
});

test('a newer quote-only decision removes the prior price from the sample', () => {
  const now = Date.parse('2026-12-09');
  const evidence = [{ website_host: 'headshotsbyscott.com', research_kind: 'pricing', entity_key: 'starting-price',
    metric_key: 'price', metric_value: null, verified_at: '2026-12-08', status: 'contact_required' }];
  assert.equal(priceSample(photographers, evidence, now).some(entry => entry.amount === 99), false);
});
