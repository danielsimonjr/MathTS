# isCurrencyAmount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/currency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/currency.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isCurrencyAmount(value: unknown): value is CurrencyAmount
```

**See Also:** [`CurrencyConvert`](../a-f/CurrencyConvert.md) · [`InflationAdjust`](InflationAdjust.md) · [`getExchangeRates`](getExchangeRates.md) · [`money`](money.md) · [`resetExchangeRates`](../n-r/resetExchangeRates.md) · [`setExchangeRates`](../s-v/setExchangeRates.md)
<!-- END GENERATED -->

Test whether a value is a `CurrencyAmount`.

## Details

- The guard reads the brand tag `isCurrencyAmount === true`, which `money` attaches.
- Returns `false` for plain numbers, currency-code strings and non-objects without throwing.

## Examples

### Basic Examples

```ts
isCurrencyAmount(money(100, 'USD')); // => true
isCurrencyAmount(100); // => false
```

### Scope

```ts
isCurrencyAmount({ amount: 100, currency: 'USD' }); // => false
isCurrencyAmount(null); // => false
```

## See Also

[`money`](money.md), [`CurrencyConvert`](../a-f/CurrencyConvert.md), and [`InflationAdjust`](InflationAdjust.md).
