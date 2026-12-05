/**
 * parcel-landed-cost
 * Zero-dependency utilities for cross-border parcel volumetric weight,
 * buying-agent FX markup landed cost, and Chinese marketplace URL normalization.
 */

function assertPositiveFinite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number`);
  }
}

function assertNonNegativeFinite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative finite number`);
  }
}

function round(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Calculate volumetric weight and chargeable weight for an international parcel.
 *
 * @param {object} input
 * @param {number} input.actualWeightKg Physical scale weight in kg
 * @param {number} input.lengthCm Outer box length in cm
 * @param {number} input.widthCm Outer box width in cm
 * @param {number} input.heightCm Outer box height in cm
 * @param {number} [input.divisor=6000] Carrier dimensional divisor (typically 5000, 6000, or 8000)
 */
export function calculateChargeableWeight({
  actualWeightKg,
  lengthCm,
  widthCm,
  heightCm,
  divisor = 6000,
}) {
  assertPositiveFinite(actualWeightKg, 'actualWeightKg');
  assertPositiveFinite(lengthCm, 'lengthCm');
  assertPositiveFinite(widthCm, 'widthCm');
  assertPositiveFinite(heightCm, 'heightCm');
  assertPositiveFinite(divisor, 'divisor');

  const volumeCm3 = lengthCm * widthCm * heightCm;
  const volumetricWeightKg = volumeCm3 / divisor;
  const chargeableWeightKg = Math.max(actualWeightKg, volumetricWeightKg);
  const billedBy = volumetricWeightKg > actualWeightKg ? 'volumetric' : 'actual';

  return {
    volumeCm3: round(volumeCm3, 2),
    actualWeightKg: round(actualWeightKg, 3),
    volumetricWeightKg: round(volumetricWeightKg, 3),
    chargeableWeightKg: round(chargeableWeightKg, 3),
    billedBy,
    divisor,
  };
}

/**
 * Compute percentage FX markup relative to interbank mid-market CNY per USD.
 * Example: mid-market 7.20 vs agent 6.78 => +6.19% markup.
 */
export function calculateFxMarkupPercent(midMarketCnyPerUsd, agentCnyPerUsd) {
  assertPositiveFinite(midMarketCnyPerUsd, 'midMarketCnyPerUsd');
  assertPositiveFinite(agentCnyPerUsd, 'agentCnyPerUsd');
  return round(((midMarketCnyPerUsd / agentCnyPerUsd) - 1) * 100, 2);
}

/**
 * Compute itemized cross-border landed cost in USD including FX spread,
 * optional agent commission, customs declaration fee, and payment surcharge.
 */
export function calculateLandedCost({
  itemCny,
  domesticShippingCny = 0,
  serviceFeePercent = 0,
  serviceFeeFlatCny = 0,
  midMarketCnyPerUsd,
  agentCnyPerUsd,
  internationalShippingUsd = 0,
  customsFeeCny = 0,
  paymentFeePercent = 0,
  paymentFeeFixedUsd = 0,
}) {
  assertNonNegativeFinite(itemCny, 'itemCny');
  assertNonNegativeFinite(domesticShippingCny, 'domesticShippingCny');
  assertNonNegativeFinite(serviceFeePercent, 'serviceFeePercent');
  assertNonNegativeFinite(serviceFeeFlatCny, 'serviceFeeFlatCny');
  assertPositiveFinite(midMarketCnyPerUsd, 'midMarketCnyPerUsd');
  assertPositiveFinite(agentCnyPerUsd, 'agentCnyPerUsd');
  assertNonNegativeFinite(internationalShippingUsd, 'internationalShippingUsd');
  assertNonNegativeFinite(customsFeeCny, 'customsFeeCny');
  assertNonNegativeFinite(paymentFeePercent, 'paymentFeePercent');
  assertNonNegativeFinite(paymentFeeFixedUsd, 'paymentFeeFixedUsd');

  const merchandiseCny = itemCny + domesticShippingCny;
  const serviceFeeCny = (merchandiseCny * serviceFeePercent) / 100 + serviceFeeFlatCny;
  const totalCnyPortion = merchandiseCny + serviceFeeCny + customsFeeCny;

  const atMidMarketUsd = totalCnyPortion / midMarketCnyPerUsd;
  const atAgentRateUsd = totalCnyPortion / agentCnyPerUsd;
  const hiddenFxCostUsd = atAgentRateUsd - atMidMarketUsd;

  const subtotalBeforePaymentUsd = atAgentRateUsd + internationalShippingUsd;
  const paymentFeeUsd =
    subtotalBeforePaymentUsd > 0
      ? (subtotalBeforePaymentUsd * paymentFeePercent) / 100 + paymentFeeFixedUsd
      : 0;
  const totalLandedUsd = subtotalBeforePaymentUsd + paymentFeeUsd;

  return {
    merchandiseCny: round(merchandiseCny, 2),
    serviceFeeCny: round(serviceFeeCny, 2),
    customsFeeCny: round(customsFeeCny, 2),
    fxMarkupPercent: calculateFxMarkupPercent(midMarketCnyPerUsd, agentCnyPerUsd),
    hiddenFxCostUsd: round(hiddenFxCostUsd, 2),
    internationalShippingUsd: round(internationalShippingUsd, 2),
    paymentFeeUsd: round(paymentFeeUsd, 2),
    totalLandedUsd: round(totalLandedUsd, 2),
  };
}

/**
 * Unwrap common agent wrapper URLs (via `?url=...`) and normalize
 * Weidian, Taobao, Tmall, and 1688 product links to canonical source URLs.
 *
 * @param {string} rawUrl
 * @returns {{ marketplace: 'weidian' | 'taobao' | 'tmall' | '1688', itemId: string, canonicalUrl: string } | null}
 */
export function normalizeMarketplaceUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;

  let current;
  try {
    current = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  // Unwrap one level of embedded `url` or `productUrl` query parameter if present
  const nested = current.searchParams.get('url') || current.searchParams.get('productUrl');
  if (nested && /^https?:\/\//i.test(nested)) {
    try {
      current = new URL(nested);
    } catch {
      // Keep outer URL if nested parameter is malformed
    }
  }

  const host = current.hostname.toLowerCase();

  // Weidian
  if (host === 'weidian.com' || host.endsWith('.weidian.com')) {
    const itemId =
      current.searchParams.get('itemID') ||
      current.searchParams.get('itemId') ||
      current.searchParams.get('itemid');
    if (itemId && /^\d+$/.test(itemId)) {
      return {
        marketplace: 'weidian',
        itemId,
        canonicalUrl: `https://weidian.com/item.html?itemID=${itemId}`,
      };
    }
    return null;
  }

  // Tmall
  if (host === 'tmall.com' || host.endsWith('.tmall.com')) {
    const itemId = current.searchParams.get('id');
    if (itemId && /^\d+$/.test(itemId)) {
      return {
        marketplace: 'tmall',
        itemId,
        canonicalUrl: `https://detail.tmall.com/item.htm?id=${itemId}`,
      };
    }
    return null;
  }

  // Taobao
  if (host === 'taobao.com' || host.endsWith('.taobao.com')) {
    const itemId = current.searchParams.get('id');
    if (itemId && /^\d+$/.test(itemId)) {
      return {
        marketplace: 'taobao',
        itemId,
        canonicalUrl: `https://item.taobao.com/item.htm?id=${itemId}`,
      };
    }
    return null;
  }

  // 1688
  if (host === '1688.com' || host.endsWith('.1688.com')) {
    const match = current.pathname.match(/\/offer\/(\d+)\.html/i);
    const itemId = match?.[1] || current.searchParams.get('offerId');
    if (itemId && /^\d+$/.test(itemId)) {
      return {
        marketplace: '1688',
        itemId,
        canonicalUrl: `https://detail.1688.com/offer/${itemId}.html`,
      };
    }
    return null;
  }

  return null;
}
