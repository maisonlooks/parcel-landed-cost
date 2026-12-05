#!/usr/bin/env node
import {
  calculateChargeableWeight,
  calculateLandedCost,
  normalizeMarketplaceUrl,
} from '../src/index.js';

const [, , command, ...rest] = process.argv;

function parseFlags(args) {
  const out = {};
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = args[i + 1];
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

if (command === 'weight') {
  const f = parseFlags(rest);
  const result = calculateChargeableWeight({
    actualWeightKg: Number(f.kg),
    lengthCm: Number(f.l),
    widthCm: Number(f.w),
    heightCm: Number(f.h),
    divisor: f.divisor ? Number(f.divisor) : 6000,
  });
  console.log(JSON.stringify(result, null, 2));
} else if (command === 'cost') {
  const f = parseFlags(rest);
  const result = calculateLandedCost({
    itemCny: Number(f.item),
    domesticShippingCny: f.domestic ? Number(f.domestic) : 0,
    serviceFeePercent: f.servicePct ? Number(f.servicePct) : 0,
    serviceFeeFlatCny: f.serviceFlat ? Number(f.serviceFlat) : 0,
    midMarketCnyPerUsd: Number(f.midFx),
    agentCnyPerUsd: Number(f.agentFx),
    internationalShippingUsd: f.intlUsd ? Number(f.intlUsd) : 0,
    customsFeeCny: f.customsCny ? Number(f.customsCny) : 0,
    paymentFeePercent: f.payPct ? Number(f.payPct) : 0,
    paymentFeeFixedUsd: f.payFixed ? Number(f.payFixed) : 0,
  });
  console.log(JSON.stringify(result, null, 2));
} else if (command === 'normalize') {
  const rawUrl = rest[0];
  const result = normalizeMarketplaceUrl(rawUrl);
  if (!result) {
    console.error('Unsupported or invalid marketplace URL');
    process.exit(1);
  }
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Usage:
  parcel-landed-cost weight --kg 2.2 --l 44 --w 35 --h 26 [--divisor 6000]
  parcel-landed-cost cost --item 500 --midFx 7.20 --agentFx 6.78 [--intlUsd 38.5] [--customsCny 8] [--payPct 2.9 --payFixed 0.3]
  parcel-landed-cost normalize "<marketplace-or-agent-url>"`);
  process.exit(command ? 1 : 0);
}
