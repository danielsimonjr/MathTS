# AnnuityDue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/wolfram-tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/wolfram-tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
AnnuityDue(payment: AnnuityPaymentInput, periods: number, interval = 1): AnnuityDueSpec
```

**See Also:** [`Annuity`](Annuity.md) · [`Cashflow`](Cashflow.md) · [`TimeValue`](../p-t/TimeValue.md)
<!-- END GENERATED -->

Wolfram-style annuity-due descriptor; payments occur at the beginning of each interval.

## Details

- Identical to `Annuity`, except payments occur at `0, q, 2q, ..., t − q`.
- `periods = Infinity` is a perpetuity due starting at `t = 0`.

## Examples

### Basic Examples

```ts
AnnuityDue(1000, 10).kind; // => 'AnnuityDue'
```

## See Also

[`Annuity`](Annuity.md), [`Cashflow`](Cashflow.md), and [`TimeValue`](../p-t/TimeValue.md).
