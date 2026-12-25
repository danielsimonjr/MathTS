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

- `pgeom(k, p)` is `1 - (1 - p)^(k + 1)` for `k = 0, 1, ...`.

## Examples

### Basic Examples

```ts
pgeom(2, 0.5); // => 0.875
```

## See Also

{qgeom@named-distributions} inverts it; {geocdf@named-distributions} is the MATLAB name.
