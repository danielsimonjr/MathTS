# canoncorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
canoncorr(XInput: NativeMatrixInput<readonly (readonly number[])[]>, YInput: NativeMatrixInput<readonly (readonly number[])[]>): CanonCorrResult
```

**See Also:** [`baringhausHenzeTest`](baringhausHenzeTest.md) · [`canonvars`](canonvars.md) · [`manova`](../m-o/manova.md) · [`manova1`](../m-o/manova1.md) · [`mardiaCombinedTest`](../m-o/mardiaCombinedTest.md) · [`mardiaKurtosisTest`](../m-o/mardiaKurtosisTest.md) · [`mardiaSkewnessTest`](../m-o/mardiaSkewnessTest.md) · [`pillaiTraceTest`](../p-r/pillaiTraceTest.md)
<!-- END GENERATED -->

Canonical correlations of two data sets and their coefficient matrices.

## Details

- `canoncorr(X, Y)` returns `{ A, B, r, U, V }`: the canonical coefficient matrices `A` (for `X`, one column per canonical variable) and `B` (for `Y`), the ascending list of canonical correlations `r`, and the canonical score matrices `U = X * A` and `V = Y * B`.

## Examples

### Basic Examples

```ts
const r = canoncorr(
  [
    [1, 2],
    [2, 3],
    [3, 5],
    [4, 5],
  ],
  [
    [3, 1],
    [4, 2],
    [6, 3],
    [6, 2],
  ]
);
[Math.round(r.r[0] * 1e12) / 1e12, Math.round(r.r[1] * 1e12) / 1e12]; // => [1, 0.755928946018]
```

## See Also

[`canonvars`](canonvars.md) reads the canonical scores of a [`manova1`](../m-o/manova1.md) result.
