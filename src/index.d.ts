export interface ChargeableWeightInput {
  /** Physical scale weight in kilograms. */
  actualWeightKg: number;
  /** Outer parcel length in centimeters. */
  lengthCm: number;
  /** Outer parcel width in centimeters. */
  widthCm: number;
  /** Outer parcel height in centimeters. */
  heightCm: number;
  /** Carrier dimensional divisor (typically 5000, 6000, or 8000). Defaults to 6000. */
  divisor?: number;
}

export interface ChargeableWeightResult {
  volumeCm3: number;
  actualWeightKg: number;
  volumetricWeightKg: number;
  chargeableWeightKg: number;
  billedBy: 'volumetric' | 'actual';
  divisor: number;
}

export interface LandedCostInput {
  itemCny: number;
  domesticShippingCny?: number;
  serviceFeePercent?: number;
  serviceFeeFlatCny?: number;
  midMarketCnyPerUsd: number;
  agentCnyPerUsd: number;
  internationalShippingUsd?: number;
  customsFeeCny?: number;
  paymentFeePercent?: number;
  paymentFeeFixedUsd?: number;
}

export interface LandedCostResult {
  merchandiseCny: number;
  serviceFeeCny: number;
  customsFeeCny: number;
  fxMarkupPercent: number;
  hiddenFxCostUsd: number;
  internationalShippingUsd: number;
  paymentFeeUsd: number;
  totalLandedUsd: number;
}

export interface NormalizedMarketplaceUrl {
  marketplace: 'weidian' | 'taobao' | 'tmall' | '1688';
  itemId: string;
  canonicalUrl: string;
}

/**
 * Calculate volumetric weight and chargeable weight for an international parcel.
 */
export function calculateChargeableWeight(input: ChargeableWeightInput): ChargeableWeightResult;

/**
 * Compute percentage FX markup relative to interbank mid-market CNY per USD.
 */
export function calculateFxMarkupPercent(
  midMarketCnyPerUsd: number,
  agentCnyPerUsd: number
): number;

/**
 * Compute itemized cross-border landed cost in USD including FX spread,
 * optional agent commission, customs declaration fee, and payment surcharge.
 */
export function calculateLandedCost(input: LandedCostInput): LandedCostResult;

/**
 * Unwrap common agent wrapper URLs (via `?url=...` or `?productUrl=...`) and
 * normalize Weidian, Taobao, Tmall, and 1688 product links to canonical URLs.
 */
export function normalizeMarketplaceUrl(rawUrl: string): NormalizedMarketplaceUrl | null;
