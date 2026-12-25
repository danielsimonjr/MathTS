# CurrencyConvert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/currency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/currency.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
CurrencyConvert(value: CurrencyAmount, toCurrency: string, options?: CurrencyConvertOptions): CurrencyAmount
CurrencyConvert(amount: number, fromCurrency: string, toCurrency: string, options?: CurrencyConvertOptions): CurrencyAmount
```

**See Also:** [`InflationAdjust`](../g-l/InflationAdjust.md) · [`getExchangeRates`](../g-l/getExchangeRates.md) · [`isCurrencyAmount`](../g-l/isCurrencyAmount.md) · [`money`](../m-q/money.md) · [`resetExchangeRates`](../r-u/resetExchangeRates.md) · [`setExchangeRates`](../r-u/setExchangeRates.md)
<!-- END GENERATED -->

Convert a monetary amount between currencies (Wolfram `CurrencyConvert` parity).

## Details

- `CurrencyConvert(amount, fromCurrency, toCurrency)` converts a plain number; `CurrencyConvert(currencyAmount, toCurrency)` converts a `CurrencyAmount` in place.
- Precision comes from `options.rate`, `options.rates`, or the session rate table set by `setExchangeRates` (built-in offline reference rates otherwise).
- `options.targetPerUnit` also converts the physical denominator of a compound rate such as `USD / gal` to `EUR / L`.
- Unknown currency codes or a missing rate in the active table throw `RangeError`; rates must be positive and finite.

## Examples

### Basic Examples

```ts
String(CurrencyConvert(100, 'USD', 'JPY')); // => "15000 JPY"
String(CurrencyConvert(money(100, 'USD'), 'EUR')); // => "92 EUR"
```

## See Also

`money`, `setExchangeRates`, and `InflationAdjust`.
