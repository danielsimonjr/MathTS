# getExchangeRates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/currency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/currency.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
getExchangeRates(): Readonly<Record<string, number>>
```

**See Also:** [`CurrencyConvert`](../a-f/CurrencyConvert.md) · [`InflationAdjust`](InflationAdjust.md) · [`isCurrencyAmount`](isCurrencyAmount.md) · [`money`](money.md) · [`resetExchangeRates`](../n-r/resetExchangeRates.md) · [`setExchangeRates`](../s-v/setExchangeRates.md)
<!-- END GENERATED -->

Return a frozen copy of the current session exchange-rate table.

## Details

- The table maps each currency code to its units per `1` unit of the base currency set by `setExchangeRates` (`'USD'` by default).
- Until `setExchangeRates` runs, the table holds the built-in static offline reference rates.
- A `resetExchangeRates` call restores the built-in table.
- The copy is frozen: mutating it does not change the session table.

## Examples

### Basic Examples

```ts
getExchangeRates().USD; // => 1
```

### Scope

```ts
Object.isFrozen(getExchangeRates()); // => true
```

## See Also

[`setExchangeRates`](../s-v/setExchangeRates.md), [`resetExchangeRates`](../n-r/resetExchangeRates.md), and [`CurrencyConvert`](../a-f/CurrencyConvert.md).
