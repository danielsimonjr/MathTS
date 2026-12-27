# FinancialBond

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/instruments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/instruments.ts)

**Surfaces:** functions export

**Usage**

```ts
FinancialBond(params: BondSpec, ambient: BondAmbient, property: 'All'): BondMetrics
FinancialBond(params: BondSpec, ambient: BondAmbient, property?: Exclude<BondProperty, 'All'>): number
FinancialBond(params: BondSpec, ambient: BondAmbient, property: BondProperty = 'Price'): number | BondMetrics
```

**See Also:** [`FinancialDerivative`](FinancialDerivative.md)
<!-- END GENERATED -->

Value a fixed-coupon, zero-coupon, or perpetual bond (Wolfram `FinancialBond`).

## Details

- Default property is the clean (flat) price; `'All'` returns the full `BondMetrics` bundle.
- `interestRate` is compounded at the coupon frequency; maturity may be numeric years or a calendar date.
- `maturity: Infinity` values a perpetual consol bond.

## Examples

### Basic Examples

```ts
FinancialBond(
  { faceValue: 1000, coupon: 0.0575, maturity: 30 },
  { interestRate: 0.06, settlement: 0 }
); // => 965.5879221212767
```

### Scope

```ts
FinancialBond(
  { faceValue: 1000, coupon: 0.05, maturity: 10 },
  { settlement: 0, price: 1000 },
  'YieldToMaturity'
); // => 0.05
```

## See Also

[`FinancialDerivative`](FinancialDerivative.md), [`TimeValue`](../p-t/TimeValue.md), and [`npv`](npv.md).
