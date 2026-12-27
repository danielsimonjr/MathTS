# InflationAdjust

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/currency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/currency.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
InflationAdjust(amount: number, fromYear: number, toYear: number, options?: InflationAdjustOptions): number
InflationAdjust(amount: CurrencyAmount, fromYear: number, toYear: number, options?: InflationAdjustOptions): CurrencyAmount
```

**See Also:** [`CurrencyConvert`](../a-f/CurrencyConvert.md) · [`getExchangeRates`](getExchangeRates.md) · [`isCurrencyAmount`](isCurrencyAmount.md) · [`money`](money.md) · [`resetExchangeRates`](../n-r/resetExchangeRates.md) · [`setExchangeRates`](../s-v/setExchangeRates.md)
<!-- END GENERATED -->

Adjust a monetary amount for inflation between two years (Wolfram `InflationAdjust` parity).

## Details

- The default data is the built-in US BLS CPI-U annual average series (1982-84 = 100), 1913 through 2025; intermediate years interpolate linearly.
- `options.cpi` supplies a custom table keyed by year; unknown years inside its range interpolate, years outside throw `RangeError`.
- `options.rate` supplies a constant annual inflation rate instead.
- A `CurrencyAmount` keeps its currency and per-unit denominator; a plain `number` returns a plain adjusted number.
- A year outside the chosen table's range throws `RangeError`.

## Examples

### Basic Examples

```ts
InflationAdjust(100, 1950, 2000); // => 714.5228215767635
```

### Scope

```ts
InflationAdjust(100, 2000, 2010, { rate: 0.03 }); // => 134.39163793441222
String(InflationAdjust(money(100, 'USD'), 1950, 2000)); // => "714.5228215767635 USD"
```

## See Also

[`money`](money.md), [`CurrencyConvert`](../a-f/CurrencyConvert.md), and [`value`](../s-v/value.md).
