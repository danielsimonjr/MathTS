# Cashflow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/wolfram-tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/wolfram-tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
Cashflow(input: | readonly number[] | Float64Array | readonly (readonly [number | FinanceDateInput, number])[] | AnnuitySpec | AnnuityDueSpec): CashflowSpec
```

**See Also:** [`Annuity`](Annuity.md) · [`AnnuityDue`](AnnuityDue.md) · [`TimeValue`](../p-t/TimeValue.md)
<!-- END GENERATED -->

Wolfram-style cash-flow schedule descriptor for use with `TimeValue`.

## Details

- Accepts a numeric array (`[c0, c1, ...]`), `[time, amount]` pairs, or an `Annuity`/`AnnuityDue` descriptor.
- Numeric-array entries get times `0, 1, 2, ...`; a finite discrete annuity is expanded into explicit timed flows.

## Examples

### Basic Examples

```ts
Cashflow([-1000, 500, 600]).kind; // => 'Cashflow'
Cashflow([-1000, 500, 600]).flows.length; // => 3
```

## See Also

[`Annuity`](Annuity.md), [`AnnuityDue`](AnnuityDue.md), and [`TimeValue`](../p-t/TimeValue.md).
