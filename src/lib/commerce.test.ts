import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDeliveryChargeBdt,
  calculateOrderTotals,
  calculateSubtotalBdt,
  canTransitionOrderStatus,
  evaluateCouponDiscount,
  formatBdt,
  generateOrderNumber,
  getDiscountPercentage,
  getEffectivePriceBdt,
  normalizeBangladeshPhone,
} from './commerce';

test('effective price uses valid discount price and ignores invalid ones', () => {
  assert.equal(getEffectivePriceBdt(1650, 1490), 1490);
  assert.equal(getEffectivePriceBdt(1650, null), 1650);
  assert.equal(getEffectivePriceBdt(1650, 1800), 1650);
  assert.equal(getEffectivePriceBdt(1650, 0), 1650);
});

test('discount percentage computes rounded savings', () => {
  assert.equal(getDiscountPercentage(1000, 850), 15);
  assert.equal(getDiscountPercentage(1000, null), 0);
  assert.equal(getDiscountPercentage(1000, 1000), 0);
});

test('subtotal sums variant discount prices multiplied by quantity', () => {
  const subtotal = calculateSubtotalBdt([
    { regularPriceBdt: 1650, discountPriceBdt: 1490, quantity: 2 },
    { regularPriceBdt: 520, discountPriceBdt: 480, quantity: 1 },
  ]);
  assert.equal(subtotal, 3460);
});

test('coupon evaluation enforces min order, percentage cap, expiry, and usage limit', () => {
  const now = new Date('2026-12-09T12:00:00Z');
  const pctCoupon = {
    code: 'WELCOME10',
    discountType: 'percentage' as const,
    discountValue: 10,
    maxDiscountBdt: 300,
    minOrderBdt: 800,
    usageLimit: 100,
    usedCount: 5,
    startsAt: null,
    expiresAt: '2027-01-01T00:00:00Z',
    isActive: true,
  };

  assert.deepEqual(evaluateCouponDiscount(pctCoupon, 700, now), {
    valid: false,
    discountBdt: 0,
    error: 'Minimum order of ৳800 required for this coupon.',
  });

  assert.deepEqual(evaluateCouponDiscount(pctCoupon, 2000, now), {
    valid: true,
    discountBdt: 200,
  });

  // Capped at maxDiscountBdt = 300
  assert.deepEqual(evaluateCouponDiscount(pctCoupon, 5000, now), {
    valid: true,
    discountBdt: 300,
  });

  // Expired coupon rejected
  const expired = { ...pctCoupon, expiresAt: '2025-01-01T00:00:00Z' };
  assert.equal(evaluateCouponDiscount(expired, 2000, now).valid, false);

  // Usage limit reached
  const maxed = { ...pctCoupon, usedCount: 100 };
  assert.equal(evaluateCouponDiscount(maxed, 2000, now).valid, false);
});

test('delivery charge respects free shipping thresholds', () => {
  const insideDhaka = { chargeBdt: 60, freeShippingMinBdt: 2500 };
  assert.equal(calculateDeliveryChargeBdt(insideDhaka, 1490), 60);
  assert.equal(calculateDeliveryChargeBdt(insideDhaka, 2500), 0);
  assert.equal(calculateDeliveryChargeBdt(insideDhaka, 0), 0);
});

test('full order totals combine subtotal, coupon discount, and zone delivery', () => {
  const totals = calculateOrderTotals({
    items: [
      { regularPriceBdt: 1650, discountPriceBdt: 1490, quantity: 1 },
      { regularPriceBdt: 520, discountPriceBdt: 480, quantity: 1 },
    ],
    coupon: {
      code: 'KINBONI150',
      discountType: 'fixed',
      discountValue: 150,
      maxDiscountBdt: null,
      minOrderBdt: 1500,
      usageLimit: null,
      usedCount: 0,
      startsAt: null,
      expiresAt: null,
      isActive: true,
    },
    shippingZone: { chargeBdt: 60, freeShippingMinBdt: 2500 },
  });

  assert.equal(totals.subtotalBdt, 1970);
  assert.equal(totals.discountBdt, 150);
  assert.equal(totals.deliveryChargeBdt, 60);
  assert.equal(totals.totalBdt, 1880);
});

test('Bangladesh phone normalization handles local and international formats', () => {
  assert.equal(normalizeBangladeshPhone('01712345678'), '01712345678');
  assert.equal(normalizeBangladeshPhone('+880 1812-345678'), '01812345678');
  assert.equal(normalizeBangladeshPhone('8801912345678'), '01912345678');
  assert.equal(normalizeBangladeshPhone('01212345678'), null); // invalid operator prefix
  assert.equal(normalizeBangladeshPhone('12345'), null);
});

test('BDT formatting localizes digits for English and Bangla', () => {
  assert.equal(formatBdt(1490, 'en'), '৳1,490');
  assert.equal(formatBdt(1490, 'bn'), '৳১,৪৯০');
});

test('order number generator produces deterministic structured format', () => {
  const id = generateOrderNumber(new Date('2026-12-09T08:00:00Z'), 4821);
  assert.equal(id, 'KB-20261209-4821');
});

test('order status transitions follow valid lifecycle rules', () => {
  assert.equal(canTransitionOrderStatus('pending', 'confirmed'), true);
  assert.equal(canTransitionOrderStatus('confirmed', 'shipped'), true);
  assert.equal(canTransitionOrderStatus('shipped', 'delivered'), true);
  assert.equal(canTransitionOrderStatus('delivered', 'cancelled'), false);
  assert.equal(canTransitionOrderStatus('cancelled', 'confirmed'), false);
  assert.equal(canTransitionOrderStatus('delivered', 'returned'), true);
});
