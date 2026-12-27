# money

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/currency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/currency.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
money(amount: number, currency: string, perUnit?: string | null): CurrencyAmount
```

**See Also:** [`CurrencyConvert`](../a-f/CurrencyConvert.md) · [`InflationAdjust`](InflationAdjust.md) · [`getExchangeRates`](getExchangeRates.md) · [`isCurrencyAmount`](isCurrencyAmount.md) · [`resetExchangeRates`](../n-r/resetExchangeRates.md) · [`setExchangeRates`](../s-v/setExchangeRates.md)
<!-- END GENERATED -->

Create a monetary quantity with currency dimension (Mathcad money units).

## Details

- `money(amount, currency)` builds a `CurrencyAmount` from a numeric amount and an ISO-4217 code or symbol (`'USD'`, `'€'`).
- `money(amount, currency, perUnit)` attaches a physical denominator such as `'kWh'`, giving a rate quantity (`0.15 USD / kWh`).
- Methods: `add` and `subtract` same-currency amounts, `scale` by a number, `to` for conversion, `format(decimals)` for display with symbol, and `valueOf()` for the raw amount.
- A non-numeric amount or an empty currency throws `TypeError`; an unparseable `perUnit` throws.

## Examples

### Basic Examples

```ts
String(money(100, 'USD')); // => "100 USD"
money(100, 'USD').format(2); // => "$100.00"
```

### Scope

```ts
String(money(0.15, 'USD', 'kWh')); // => "0.15 USD / kWh"
String(money(100, 'USD').to('EUR')); // => "92 EUR"
```

## See Also

[`CurrencyConvert`](../a-f/CurrencyConvert.md), [`isCurrencyAmount`](isCurrencyAmount.md), and [`InflationAdjust`](InflationAdjust.md).
