# manova

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/manova-and-canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/manova-and-canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
manova(YInput: NativeMatrixInput<readonly (readonly number[])[]>, factorsInput: readonly FactorLabel[] | readonly (readonly FactorLabel[])[], opts?: ManovaOptions): ManovaResult
```

**See Also:** [`baringhausHenzeTest`](../a-c/baringhausHenzeTest.md) · [`canoncorr`](../a-c/canoncorr.md) · [`canonvars`](../a-c/canonvars.md) · [`manova1`](manova1.md) · [`mardiaCombinedTest`](mardiaCombinedTest.md) · [`mardiaKurtosisTest`](mardiaKurtosisTest.md) · [`mardiaSkewnessTest`](mardiaSkewnessTest.md) · [`pillaiTraceTest`](../p-r/pillaiTraceTest.md)
<!-- END GENERATED -->

Multivariate analysis of variance over one or more factors.

## Details

- `manova(Y, factors, opts?)` tests each factor (or their model, over `opts`) of the multivariate response matrix `Y` (one row per observation) and returns `{ effects, sscps, ... }` where each `effects` entry reports the four classical statistics per effect: Wilks' lambda (with `statistic`, `fStatistic`, `df1`, `df2`, `pValue`), the Pillai trace (reported as `pillai`, its value `1 - lambda` scaled), the Hotelling-Lawley trace and Roy's largest root.
- `opts` follows `ManovaOptions` (model formula pieces, the error SSCP).

## Examples

### Basic Examples

```ts
const r = manova(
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
Math.round(r.effects[0].wilks.statistic * 1e12) / 1e12; // => 0.039215686275
```

## See Also

[`manova1`](manova1.md) is the balanced one-way special case, and [`wilksWTest`](../t-x/wilksWTest.md) the two-sample statistic.
