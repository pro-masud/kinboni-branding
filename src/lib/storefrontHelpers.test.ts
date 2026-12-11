import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTelHref,
  buildWhatsAppOrderUrl,
  calculateFreeDeliveryProgress,
  normalizeWhatsAppDigits,
} from './storefrontHelpers';

test('calculateFreeDeliveryProgress computes partial progress accurately', () => {
  const res = calculateFreeDeliveryProgress(790, 2500);
  assert.ok(res);
  assert.equal(res.eligible, false);
  assert.equal(res.thresholdBdt, 2500);
  assert.equal(res.remainingBdt, 1710);
  assert.equal(res.progressPercent, 32);
});

test('calculateFreeDeliveryProgress unlocks at and above threshold and clamps to 100%', () => {
  const exact = calculateFreeDeliveryProgress(2500, 2500);
  assert.ok(exact);
  assert.equal(exact.eligible, true);
  assert.equal(exact.remainingBdt, 0);
  assert.equal(exact.progressPercent, 100);

  const over = calculateFreeDeliveryProgress(3850, 2500);
  assert.ok(over);
  assert.equal(over.eligible, true);
  assert.equal(over.remainingBdt, 0);
  assert.equal(over.progressPercent, 100);
});

test('calculateFreeDeliveryProgress handles zero subtotal and missing thresholds', () => {
  const zero = calculateFreeDeliveryProgress(0, 2500);
  assert.ok(zero);
  assert.equal(zero.eligible, false);
  assert.equal(zero.remainingBdt, 2500);
  assert.equal(zero.progressPercent, 0);

  assert.equal(calculateFreeDeliveryProgress(1200, null), null);
  assert.equal(calculateFreeDeliveryProgress(1200, 0), null);
});

test('normalizeWhatsAppDigits converts Bangladesh local and international numbers cleanly', () => {
  assert.equal(normalizeWhatsAppDigits('01711-223344'), '8801711223344');
  assert.equal(normalizeWhatsAppDigits('+880 1700-000000'), '8801700000000');
  assert.equal(normalizeWhatsAppDigits(''), '8801700000000');
});

test('buildWhatsAppOrderUrl builds bilingual product-aware WhatsApp links', () => {
  const bnUrl = buildWhatsAppOrderUrl('01712345678', 'bn', 'বাছাইকৃত আজওয়া খেজুর');
  assert.ok(bnUrl.startsWith('https://wa.me/8801712345678?text='));
  assert.ok(decodeURIComponent(bnUrl).includes('বাছাইকৃত আজওয়া খেজুর'));

  const enUrl = buildWhatsAppOrderUrl('+880 1700-000000', 'en');
  assert.ok(enUrl.startsWith('https://wa.me/8801700000000?text='));
  assert.ok(decodeURIComponent(enUrl).includes('KINBONI'));
});

test('buildTelHref normalizes store phone numbers cleanly', () => {
  assert.equal(buildTelHref('+880 1700-000000'), 'tel:+8801700000000');
  assert.equal(buildTelHref('01711-000000'), 'tel:+8801711000000');
  assert.equal(buildTelHref(''), 'tel:+8801700000000');
});
