# pgeom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/pearson-and-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/pearson-and-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
pgeom(x: NumericArg, ...params: (NumericArg | 'upper')[]) => NumericResult
```

**See Also:** [`pearsinv`](pearsinv.md) · [`qgeom`](qgeom.md) · [`rcauchy`](../r-w/rcauchy.md) · [`rgeom`](../r-w/rgeom.md) · [`rlogis`](../r-w/rlogis.md)
<!-- END GENERATED -->

Geometric distribution function (Mathcad): the probability of at most `k` failures.

## Details

- For an integer `k >= 0` the cumulative probability is `1 - (1 - p)^(k + 1)`. Success on the very first trial corresponds to `k = 0` failures.

## Examples

### Basic Examples

```ts
pgeom(2, 0.5); // => 0.875
```

## See Also

[`qgeom`](qgeom.md) inverts it; [`geocdf`](../b-h/geocdf.md) is the MATLAB name.
