# canonvars

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
canonvars(inputOrX: Manova1Result | NativeMatrixInput<readonly (readonly number[])[]>, groupOrY?: readonly FactorLabel[] | NativeMatrixInput<readonly (readonly number[])[]>): CanonVarsResult
```

**See Also:** [`baringhausHenzeTest`](baringhausHenzeTest.md) · [`canoncorr`](canoncorr.md) · [`manova`](../m-o/manova.md) · [`manova1`](../m-o/manova1.md) · [`mardiaCombinedTest`](../m-o/mardiaCombinedTest.md) · [`mardiaKurtosisTest`](../m-o/mardiaKurtosisTest.md) · [`mardiaSkewnessTest`](../m-o/mardiaSkewnessTest.md) · [`pillaiTraceTest`](../p-r/pillaiTraceTest.md)
<!-- END GENERATED -->

Canonical scores of a one-way MANOVA result.

## Details

- `canonvars(manova1Result)` (or with `X`, `group` directly) computes the canonical scores of the [`manova1`](../m-o/manova1.md) solution: `{ scores, coefficients }` where `coefficients` holds the eigenvectors of the between-to-within SSCP ratio and `scores` is each observation projected on them (one column per nonzero canonical root).

## Examples

### Basic Examples

```ts
const m = manova1(
  [
    [1, 1],
    [2, 2],
    [5, 5],
    [6, 6],
    [1.5, 1],
    [5.5, 6],
  ],
  [0, 0, 1, 1, 0, 1]
);
canonvars(m).scores.length; // => 6
```

## See Also

[`canoncorr`](canoncorr.md) computes the two-sample analog.
