# resetExchangeRates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/currency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/currency.ts)

**Surfaces:** functions export

**Usage**

```ts
resetExchangeRates(): void
```

**See Also:** [`CurrencyConvert`](../a-f/CurrencyConvert.md) · [`InflationAdjust`](../g-l/InflationAdjust.md) · [`getExchangeRates`](../g-l/getExchangeRates.md) · [`isCurrencyAmount`](../g-l/isCurrencyAmount.md) · [`money`](../m-q/money.md) · [`setExchangeRates`](setExchangeRates.md)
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
