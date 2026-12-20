import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paidGoogleSource, taggedWorkizUrl } from '../src/scripts/workiz-attribution.mjs';

const host = 'https://www.fluidplumbingllc.com/';
const at = (q = '') => new URL(q, host);
const time = 100_000;
const storage = () => {
  const values = new Map();
  return { getItem: k => values.get(k), setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k) };
};

test('only paid Google signals enter attribution', () => {
  for (const q of ['?gclid=x', '?gbraid=x', '?wbraid=x', '?utm_source=Google&utm_medium=CPC']) {
    assert.equal(paidGoogleSource(at(q), '', storage(), time), true, q);
  }
  for (const q of ['', '?gclid=', '?utm_source=google&utm_medium=organic', '?utm_source=bing&utm_medium=cpc',
    '?gclid=x&utm_source=facebook', '?workiz=complete']) {
    assert.equal(paidGoogleSource(at(q), '', storage(), time), false, q);
  }
});

test('carry across internal pages; expire and clear on a new source', () => {
  const s = storage();
  paidGoogleSource(at('?gclid=x'), '', s, time);
  assert.equal(paidGoogleSource(at('services/'), host, s, time + 1000), true);
  assert.equal(paidGoogleSource(at('services/'), host, s, time + 30 * 60 * 1000), false);
  assert.equal(paidGoogleSource(at(), 'https://www.google.com/', s, time + 1000), false);
  assert.equal(paidGoogleSource(at(), host, s, time + 1000), false);
  paidGoogleSource(at('?gclid=x'), '', s, time);
  assert.equal(paidGoogleSource(at('?utm_source=facebook'), '', s, time + 1000), false);
  assert.equal(paidGoogleSource(at(), host, s, time + 1000), false);
});

test('paid landing page still works when browser storage is unavailable', () => {
  assert.equal(paidGoogleSource(at('?gclid=x'), '', null, time), true);
  assert.equal(paidGoogleSource(at(), '', null, time), false);
});

test('only Workiz scheduler URLs without an existing group are tagged', () => {
  const scheduler = 'https://online-booking.workiz.com/?ac=test&lang=en';
  const tagged = new URL(taggedWorkizUrl(scheduler));
  assert.deepEqual(Object.fromEntries(tagged.searchParams), { ac: 'test', lang: 'en', ad_group: 'Google Ads' });
  for (const u of ['tel:9373690346', 'https://online-booking.workiz.com.evil.test/?ac=test',
    'http://online-booking.workiz.com/?ac=test', 'https://online-booking.workiz.com/',
    scheduler + '&ad_group=Referral', '/services/']) assert.equal(taggedWorkizUrl(u), null, u);
});
