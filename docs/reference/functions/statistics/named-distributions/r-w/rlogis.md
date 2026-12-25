# rlogis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/pearson-and-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/pearson-and-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
rlogis(m: number, l: number, s: number, options?: StreamOptions): number[]
```

**See Also:** [`pearsinv`](../i-q/pearsinv.md) · [`pgeom`](../i-q/pgeom.md) · [`qgeom`](../i-q/qgeom.md) · [`rcauchy`](rcauchy.md) · [`rgeom`](rgeom.md)
<!-- END GENERATED -->

Vector of logistic random numbers (Mathcad).

## Details

- `rlogis(m, l, s, options?)` draws `m` values at location `l` and scale `s > 0`; `seed` or `stream` fixes the run.

## Examples

### Basic Examples

```ts
rlogis(3, 0, 1, { seed: 1 }).length; // => 3
```

## See Also

{rcauchy@named-distributions} is the heavy-tailed neighbor.
