# rcauchy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/pearson-and-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/pearson-and-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
rcauchy(m: number, l: number, s: number, options?: StreamOptions): number[]
```

**See Also:** [`pearsinv`](../i-q/pearsinv.md) · [`pgeom`](../i-q/pgeom.md) · [`qgeom`](../i-q/qgeom.md) · [`rgeom`](rgeom.md) · [`rlogis`](rlogis.md)
<!-- END GENERATED -->

Vector of Cauchy random numbers (Mathcad).

## Details

- `rcauchy(m, l, s, options?)` draws `m` values at location `l` and scale `s > 0`; `seed` or `stream` fixes the run.

## Examples

### Basic Examples

```ts
rcauchy(3, 0, 1, { seed: 1 }).length; // => 3
```

## See Also

{rlogis@named-distributions} is the finite-variance neighbor.
