# MomentEvaluate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
MomentEvaluate(spec: MomentDescriptor, input: NumericSeq | Distribution): number
MomentEvaluate(spec: readonly MomentDescriptor[], input: NumericSeq | Distribution): number[]
MomentEvaluate(spec: (ctx: MomentContext) => number, input: NumericSeq | Distribution): number
```

**See Also:** [`ContraharmonicMean`](../a-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md) · [`cumfreq`](../a-c/cumfreq.md)
<!-- END GENERATED -->

Evaluate a moment or cumulant expression over a sample or distribution (Wolfram `MomentEvaluate` parity).

## Details

- The spec is one `{ kind, order }` descriptor, an array of them, or a callback that receives the context `{ raw, central, factorial, cumulant, kstat, mean, variance }`.
- `kind` is `'raw'`, `'central'`, `'factorial'`, `'cumulant'`, or `'kstat'`; `order` is a non-negative integer.
- Over a distribution the raw and central moments come from quadrature; cumulants derive from the raw moments.

## Examples

### Basic Examples

```ts
MomentEvaluate({ kind: 'raw', order: 1 }, [1, 2, 3, 4]); // => 2.5
MomentEvaluate({ kind: 'central', order: 2 }, [1, 2, 3, 4]); // => 1.25
```

### Scope

```ts
MomentEvaluate(
  [
    { kind: 'raw', order: 1 },
    { kind: 'central', order: 2 },
  ],
  [1, 2, 3, 4]
);
// => [2.5, 1.25]
```

## See Also

[`FactorialMoment`](../d-h/FactorialMoment.md), [`Cumulant`](../a-c/Cumulant.md), and [`kstat`](../i-l/kstat.md).
