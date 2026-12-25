# manova1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
manova1(XInput: NativeMatrixInput<readonly (readonly number[])[]>, group: readonly FactorLabel[], opts?: Manova1Options): Manova1Result
```

**See Also:** [`baringhausHenzeTest`](../a-c/baringhausHenzeTest.md) · [`canoncorr`](../a-c/canoncorr.md) · [`canonvars`](../a-c/canonvars.md) · [`manova`](manova.md) · [`mardiaCombinedTest`](mardiaCombinedTest.md) · [`mardiaKurtosisTest`](mardiaKurtosisTest.md) · [`mardiaSkewnessTest`](mardiaSkewnessTest.md) · [`pillaiTraceTest`](../p-r/pillaiTraceTest.md)
<!-- END GENERATED -->

Balanced one-way multivariate analysis of variance.

## Details

- `manova1(X, group, opts?)` splits the rows of the observation matrix `X` by the factor labels `group` and reports `{ d, p, B, W, T, eigenval, eigenvec, df, means }`: the dimension, the Wilks p-values per canonical root, and the between (`B`), within (`W`) and total (`T`) SSCP matrices with their dominant eigenvectors (the canonical directions of the group separation).

## Examples

### Basic Examples

```ts
const r = manova1(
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
[Math.round(r.p[0] * 1e12) / 1e12, r.d]; // => [0.007765863082, 1]
```

## See Also

[`canonvars`](../a-c/canonvars.md) reads its canonical scores, and [`manova`](manova.md) handles multi-factor models.
