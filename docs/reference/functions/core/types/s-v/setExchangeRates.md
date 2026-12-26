# setExchangeRates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/currency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/currency.ts)

**Surfaces:** functions export

**Usage**

```ts
setExchangeRates(rates: Readonly<Record<string, number>>, base?: string): void
```

**See Also:** [`CurrencyConvert`](../a-f/CurrencyConvert.md) · [`InflationAdjust`](../g-m/InflationAdjust.md) · [`getExchangeRates`](../g-m/getExchangeRates.md) · [`isCurrencyAmount`](../g-m/isCurrencyAmount.md) · [`money`](../g-m/money.md) · [`resetExchangeRates`](../n-r/resetExchangeRates.md)
<!-- END GENERATED -->

Set the session-wide offline exchange-rate table used by `CurrencyConvert`.

## Details

- Each entry gives units of a currency per `1` unit of `base` (default `'USD'`); the base code is recorded with rate `1`.
- The call replaces the whole session table, not merges with it.
- Rates must be positive finite numbers; non-numeric entries, a non-object table, or non-positive rates throw.
- Symbolic codes (`'$'`, `'€'`) normalize to their ISO-4217 codes, and codes are upper-cased.

## Examples

### Basic Examples

```ts
setExchangeRates({ EUR: 1.1, GBP: 1.3 });
getExchangeRates().EUR; // => 1.1
```

## See Also

[`getExchangeRates`](../g-m/getExchangeRates.md), [`resetExchangeRates`](../n-r/resetExchangeRates.md), and [`CurrencyConvert`](../a-f/CurrencyConvert.md).
