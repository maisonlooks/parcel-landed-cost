# parcel-landed-cost

Zero-dependency JavaScript (ESM) library and CLI for cross-border shopping math:
- **Volumetric & Chargeable Weight**: compare physical scale weight against `L × W × H / divisor` (`5000`, `6000`, or `8000`).
- **True Landed Cost & FX Spread**: quantify exchange-rate markup, service fees, customs declaration charges, and payment gateway surcharges in USD.
- **Marketplace URL Normalization**: strip tracking parameters and unwrap common buying-agent wrapper links back to canonical Weidian, Taobao, Tmall, and 1688 product URLs.

Built for transparent cross-border cost analysis and used alongside the live buying-agent comparison tables on [MaisonLooks Agent Spreadsheets](https://maisonlooks.com/en/spreadsheet) and the [Cross-Border Buying Guide](https://maisonlooks.com/en/guide).

## Quick Start

Requires Node.js 18+. No external dependencies needed.

```bash
npm test
```

### Library Usage

```js
import {
  calculateChargeableWeight,
  calculateLandedCost,
  normalizeMarketplaceUrl,
} from './src/index.js';

const weight = calculateChargeableWeight({
  actualWeightKg: 2.2,
  lengthCm: 44,
  widthCm: 35,
  heightCm: 26,
  divisor: 6000,
});
// => { volumeCm3: 40040, volumetricWeightKg: 6.673, chargeableWeightKg: 6.673, billedBy: 'volumetric', ... }

const cost = calculateLandedCost({
  itemCny: 500,
  domesticShippingCny: 10,
  midMarketCnyPerUsd: 7.20,
  agentCnyPerUsd: 6.78,
  internationalShippingUsd: 38.5,
  customsFeeCny: 8,
  paymentFeePercent: 2.9,
  paymentFeeFixedUsd: 0.3,
});
// => { fxMarkupPercent: 6.19, hiddenFxCostUsd: 4.46, totalLandedUsd: 118.53, ... }

const normalized = normalizeMarketplaceUrl(
  'https://shop123.v.weidian.com/item.html?itemID=7234567890&spider_token=abc'
);
// => { marketplace: 'weidian', itemId: '7234567890', canonicalUrl: 'https://weidian.com/item.html?itemID=7234567890' }
```

### CLI Usage

```bash
node bin/cli.js weight --kg 2.2 --l 44 --w 35 --h 26 --divisor 6000
node bin/cli.js cost --item 500 --domestic 10 --midFx 7.20 --agentFx 6.78 --intlUsd 38.5 --customsCny 8 --payPct 2.9 --payFixed 0.3
node bin/cli.js normalize "https://item.taobao.com/item.htm?id=6543210987&spm=a1z10"
```

## License

MIT — see [LICENSE](./LICENSE).
