# resetExchangeRates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/currency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/currency.ts)

**Surfaces:** functions export

**Usage**

```ts
resetExchangeRates(): void
```

**See Also:** [`CurrencyConvert`](../a-l/CurrencyConvert.md) · [`InflationAdjust`](../a-l/InflationAdjust.md) · [`getExchangeRates`](../a-l/getExchangeRates.md) · [`isCurrencyAmount`](../a-l/isCurrencyAmount.md) · [`money`](money.md) · [`setExchangeRates`](setExchangeRates.md)
<!-- END GENERATED -->

Restore the session exchange-rate table to the built-in static reference rates.

## Details

- The call clears the session table set by `setExchangeRates`; the next read returns the built-in offline reference rates per `1` USD.
- Takes no arguments and returns nothing.

## Examples

### Basic Examples

```ts
setExchangeRates({ EUR: 1.1 });
resetExchangeRates();
getExchangeRates().EUR; // => 0.92
```

## See Also

`getExchangeRates`, `setExchangeRates`, and `CurrencyConvert`.
