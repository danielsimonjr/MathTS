# normalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
normalize(x: NumericVec, method?: NormalizeMethod, methodArg?: NormalizeMethodArg | NormalizeOptions, opts?: NormalizeOptions): number[]
normalize(x: readonly (readonly number[])[], method?: NormalizeMethod, methodArg?: NormalizeMethodArg | NormalizeOptions, opts?: NormalizeOptions): number[][]
```

**See Also:** [`accumarray`](../_-c/accumarray.md) · [`discretize`](../d-h/discretize.md) · [`findgroups`](../d-h/findgroups.md) · [`groupcounts`](../d-h/groupcounts.md) · [`groupfilter`](../d-h/groupfilter.md) · [`groupsummary`](../d-h/groupsummary.md) · [`grouptransform`](../d-h/grouptransform.md) · [`splitapply`](../s/splitapply.md)
<!-- END GENERATED -->

Normalize an array by a selected method (`normalize` parity).

## Details

- Methods: `'zscore'` (default, sample std; `'robust'` uses median/scaled MAD), `'norm'` (p-norm, default `p = 2`), `'center'` (subtract `'mean'`, `'median'`, or a scalar), `'scale'` (divide by `'std'`, `'mad'`, `'iqr'`, `'first'`, or a scalar), `'range'` (rescale to `[a, b]`, default `[0, 1]`), and `'medianiqr'`.
- The optional third argument is the method sub-option or options; `{ ddof }` (default `1`) and `{ dim }` (`0` column-wise, `1` row-wise for 2-D input) tune the rest.
- NaN entries stay NaN.

## Examples

### Basic Examples

```ts
normalize([1, 2, 3, 4]); // => [-1.161895003862225, -0.3872983346207417, 0.3872983346207417, 1.161895003862225]
normalize([1, 2, 3, 4], 'range', [0, 10]); // => [0, 3.333333333333333, 6.666666666666666, 10]
```

## See Also

[`zscore`](../w-z/zscore.md) is the plain z-score, and [`rescale`](../../../arithmetic/ufuncs/p-s/rescale.md) the MATLAB rescaler.
