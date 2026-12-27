# Annuity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/wolfram-tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/wolfram-tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
Annuity(payment: AnnuityPaymentInput, periods: number, interval = 1): AnnuitySpec
```

**See Also:** [`AnnuityDue`](AnnuityDue.md) · [`Cashflow`](Cashflow.md) · [`TimeValue`](../p-t/TimeValue.md)
<!-- END GENERATED -->

Wolfram-style ordinary annuity descriptor; payments occur at the end of each interval.

## Details

- Returns a frozen `AnnuitySpec` for use with `TimeValue` or `Cashflow`.
- Payments occur at `q, 2q, ..., t`; `payment` may be a constant or a function `(time) => amount`.
- `periods = Infinity` gives a perpetuity; `interval = 0` gives a continuous payment stream.

## Examples

### Basic Examples

```ts
Annuity(1000, 10).kind; // => 'Annuity'
Annuity(1000, 10).periods; // => 10
```

## See Also

[`AnnuityDue`](AnnuityDue.md), [`Cashflow`](Cashflow.md), and [`TimeValue`](../p-t/TimeValue.md).
