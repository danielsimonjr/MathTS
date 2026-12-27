# FinancialDerivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/instruments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/instruments.ts)

**Surfaces:** functions export

**Usage**

```ts
FinancialDerivative(instrument: DerivativeInstrument, params: DerivativeParams, market: DerivativeMarket, property: 'All' | 'Greeks'): DerivativeGreeks
FinancialDerivative(instrument: DerivativeInstrument, params: DerivativeParams, market: DerivativeMarket, property: readonly DerivativeProperty[]): number[]
FinancialDerivative(instrument: DerivativeInstrument, params: DerivativeParams, market: DerivativeMarket, property?: DerivativeProperty): number
FinancialDerivative(instrument: DerivativeInstrument, params: DerivativeParams, market: DerivativeMarket, property: DerivativeProperty | 'All' | 'Greeks' | readonly DerivativeProperty[] = 'Value'): number | number[] | DerivativeGreeks
```

**See Also:** [`FinancialBond`](FinancialBond.md)
<!-- END GENERATED -->

Price a European or American option and compute its Greeks (Wolfram `FinancialDerivative`).

## Details

- European vanilla options use closed-form Black-Scholes-Merton; `'CashOrNothing'` digital options have exact formulas.
- American vanilla options use a Cox-Ross-Rubinstein binomial tree.
- `'All'`/`'Greeks'` return the full `DerivativeGreeks` bundle; a single property name returns a scalar.

## Examples

### Basic Examples

```ts
FinancialDerivative(
  ['European', 'Call'],
  { strikePrice: 100, expiration: 1 },
  { currentPrice: 100, interestRate: 0.05, volatility: 0.2 }
); // => 10.450583572185565
```

### Scope

```ts
FinancialDerivative(
  ['European', 'Call'],
  { strikePrice: 100, expiration: 1 },
  { currentPrice: 100, interestRate: 0.05, volatility: 0.2 },
  'Delta'
); // => 0.6368306511756191
```

## See Also

[`FinancialBond`](FinancialBond.md), [`TimeValue`](../p-t/TimeValue.md), and [`MortalityData`](MortalityData.md).
