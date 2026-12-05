import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateChargeableWeight,
  calculateFxMarkupPercent,
  calculateLandedCost,
  normalizeMarketplaceUrl,
} from '../src/index.js';

test('calculateChargeableWeight flags volumetric billing on bulky cartons', () => {
  const res = calculateChargeableWeight({
    actualWeightKg: 2.2,
    lengthCm: 44,
    widthCm: 35,
    heightCm: 26,
    divisor: 6000,
  });
  assert.equal(res.volumeCm3, 40040);
  assert.equal(res.volumetricWeightKg, 6.673);
  assert.equal(res.chargeableWeightKg, 6.673);
  assert.equal(res.billedBy, 'volumetric');
});

test('calculateChargeableWeight uses actual weight for dense parcels', () => {
  const res = calculateChargeableWeight({
    actualWeightKg: 3.5,
    lengthCm: 25,
    widthCm: 20,
    heightCm: 15,
    divisor: 6000,
  });
  assert.equal(res.volumetricWeightKg, 1.25);
  assert.equal(res.chargeableWeightKg, 3.5);
  assert.equal(res.billedBy, 'actual');
});

test('calculateFxMarkupPercent computes positive spread when agent rate is lower', () => {
  assert.equal(calculateFxMarkupPercent(7.2, 6.78), 6.19);
  assert.equal(calculateFxMarkupPercent(7.2, 7.2), 0);
});

test('calculateLandedCost breaks down FX spread, customs, shipping, and PayPal fee', () => {
  const res = calculateLandedCost({
    itemCny: 500,
    domesticShippingCny: 10,
    serviceFeePercent: 0,
    midMarketCnyPerUsd: 7.2,
    agentCnyPerUsd: 6.78,
    internationalShippingUsd: 38.5,
    customsFeeCny: 8,
    paymentFeePercent: 2.9,
    paymentFeeFixedUsd: 0.3,
  });
  assert.equal(res.merchandiseCny, 510);
  assert.equal(res.fxMarkupPercent, 6.19);
  assert.equal(res.hiddenFxCostUsd, 4.46);
  assert.equal(res.totalLandedUsd, 118.53);
});

test('normalizeMarketplaceUrl cleans Weidian, Taobao, Tmall, 1688 and agent wrapper URLs', () => {
  assert.deepEqual(
    normalizeMarketplaceUrl('https://shop123.v.weidian.com/item.html?itemID=7234567890&spider_token=abc'),
    {
      marketplace: 'weidian',
      itemId: '7234567890',
      canonicalUrl: 'https://weidian.com/item.html?itemID=7234567890',
    },
  );

  assert.deepEqual(
    normalizeMarketplaceUrl('https://item.taobao.com/item.htm?id=6543210987&spm=a1z10'),
    {
      marketplace: 'taobao',
      itemId: '6543210987',
      canonicalUrl: 'https://item.taobao.com/item.htm?id=6543210987',
    },
  );

  assert.deepEqual(
    normalizeMarketplaceUrl('https://detail.1688.com/offer/812345678901.html?spm=a261y'),
    {
      marketplace: '1688',
      itemId: '812345678901',
      canonicalUrl: 'https://detail.1688.com/offer/812345678901.html',
    },
  );

  assert.deepEqual(
    normalizeMarketplaceUrl(
      'https://example-agent.com/item?url=https%3A%2F%2Fdetail.tmall.com%2Fitem.htm%3Fid%3D9988776655',
    ),
    {
      marketplace: 'tmall',
      itemId: '9988776655',
      canonicalUrl: 'https://detail.tmall.com/item.htm?id=9988776655',
    },
  );

  assert.equal(normalizeMarketplaceUrl('https://example.com/unknown'), null);
});
