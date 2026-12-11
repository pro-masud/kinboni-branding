import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateOrderLineItems,
  escapeCsvCell,
  escapeXml,
  isPgErrorCode,
  isSafeUrl,
  parsePositiveIntId,
} from './validation.ts';

describe('server validation helpers', () => {
  it('parsePositiveIntId accepts positive integers and rejects invalid values', () => {
    assert.equal(parsePositiveIntId('42'), 42);
    assert.equal(parsePositiveIntId(7), 7);
    assert.equal(parsePositiveIntId('0'), null);
    assert.equal(parsePositiveIntId('-5'), null);
    assert.equal(parsePositiveIntId('12.5'), null);
    assert.equal(parsePositiveIntId('12abc'), null);
    assert.equal(parsePositiveIntId('notanumber'), null);
    assert.equal(parsePositiveIntId(NaN), null);
    assert.equal(parsePositiveIntId('99999999999999'), null);
  });

  it('isSafeUrl allows http/https and safe relative paths while blocking dangerous schemes', () => {
    assert.equal(isSafeUrl('https://kinboni.com/shop'), true);
    assert.equal(isSafeUrl('http://localhost:3000/uploads/img.webp'), true);
    assert.equal(isSafeUrl('/assets/products/ghee.jpg'), true);
    assert.equal(isSafeUrl('/shop', true), true);
    assert.equal(isSafeUrl('/shop', false), false);
    assert.equal(isSafeUrl('//evil.example/payload'), false);
    assert.equal(isSafeUrl('javascript:alert(1)'), false);
    assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(isSafeUrl('   '), false);
  });

  it('escapeXml escapes special XML characters', () => {
    assert.equal(
      escapeXml('https://kinboni.com/product/a&b<"c">\'d\''),
      'https://kinboni.com/product/a&amp;b&lt;&quot;c&quot;&gt;&apos;d&apos;'
    );
  });

  it('escapeCsvCell quotes strings and neutralizes spreadsheet formulas', () => {
    assert.equal(escapeCsvCell('Rahim'), '"Rahim"');
    assert.equal(escapeCsvCell(1250), '"1250"');
    assert.equal(escapeCsvCell('=SUM(A1:A5)'), '"\'=SUM(A1:A5)"');
    assert.equal(escapeCsvCell('+01711000000'), '"\'+01711000000"');
    assert.equal(escapeCsvCell('He said "Hi"'), '"He said ""Hi"""');
  });

  it('isPgErrorCode detects direct and Drizzle-wrapped cause codes', () => {
    assert.equal(isPgErrorCode({ code: '23505' }, '23505'), true);
    assert.equal(isPgErrorCode({ cause: { code: '23503' } }, '23503'), true);
    assert.equal(isPgErrorCode({ code: '22P02' }, '23505'), false);
    assert.equal(isPgErrorCode(null, '23505'), false);
  });

  it('aggregateOrderLineItems merges duplicate variants and rejects conflicting productIds', () => {
    const merged = aggregateOrderLineItems([
      { productId: 1, variantId: 10, quantity: 2 },
      { productId: 2, variantId: 20, quantity: 1 },
      { productId: 1, variantId: 10, quantity: 3 },
    ]);
    assert.equal(merged.error, undefined);
    assert.deepEqual(merged.items, [
      { productId: 1, variantId: 10, quantity: 5 },
      { productId: 2, variantId: 20, quantity: 1 },
    ]);

    const conflict = aggregateOrderLineItems([
      { productId: 1, variantId: 10, quantity: 1 },
      { productId: 2, variantId: 10, quantity: 1 },
    ]);
    assert.ok(conflict.error);

    const overflow = aggregateOrderLineItems([
      { productId: 1, variantId: 10, quantity: 30 },
      { productId: 1, variantId: 10, quantity: 25 },
    ]);
    assert.ok(overflow.error);
  });
});
