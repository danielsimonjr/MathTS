# boxcox_normmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/boxcox.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/boxcox.ts)

**Surfaces:** functions export

**Usage**

```ts
boxcox_normmax(x: NumericSequence, opts?: BoxCoxNormmaxOptions & { method?: 'pearsonr' | 'mle'; }): number
boxcox_normmax(x: NumericSequence, opts: BoxCoxNormmaxOptions & { method: 'all'; }): [number, number]
```

**See Also:** [`boxcox`](boxcox.md) · [`boxcox_llf`](boxcox_llf.md) · [`boxcox_normplot`](boxcox_normplot.md)
<!-- END GENERATED -->

The Box-Cox lambda that best normalizes a sample (`scipy.stats.boxcox_normmax` parity).

## Details

- The objective is `'pearsonr'` (default: maximize the normal probability-plot correlation), `'mle'`, or `'all'` (a 3-vector of both plus the data-driven `'pearsonr'` optimum).
- `{ brack: [a, b] }` brackets the 1-D optimizer (default `[-2, 2]`).
- Data must be strictly positive and finite.

## Examples

### Basic Examples

```ts
boxcox_normmax([1, 2, 3, 4, 5]); // => 0.9654464768410429
```

## See Also

[`boxcox`](boxcox.md) applies the transformation.
