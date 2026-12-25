# qgeom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/pearson-and-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/pearson-and-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
qgeom(p: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`pearsinv`](pearsinv.md) · [`pgeom`](pgeom.md) · [`rcauchy`](../r-w/rcauchy.md) · [`rgeom`](../r-w/rgeom.md) · [`rlogis`](../r-w/rlogis.md)
<!-- END GENERATED -->

Geometric quantile (Mathcad): the least failures `k` with `pgeom(k, q) >= p`.

## Details

- `qgeom(p, q)` takes the target probability `p` and the success probability `q`.

## Examples

### Basic Examples

```ts
qgeom(0.8, 0.5); // => 2
```

## See Also

{pgeom@named-distributions} is the forward form.
