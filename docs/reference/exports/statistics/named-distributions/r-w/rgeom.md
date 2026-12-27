# rgeom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/pearson-and-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/pearson-and-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
rgeom(m: number, p: number, options?: StreamOptions): number[]
```

**See Also:** [`pearsinv`](../i-q/pearsinv.md) · [`pgeom`](../i-q/pgeom.md) · [`qgeom`](../i-q/qgeom.md) · [`rcauchy`](rcauchy.md) · [`rlogis`](rlogis.md)
<!-- END GENERATED -->

Vector of geometric random numbers, the failures before a success (Mathcad).

## Details

- `rgeom(m, p, options?)` draws `m` values with the success probability `p` in (0, 1]; `seed` or `stream` fixes the run, and without them the global MATLAB stream is used.

## Examples

### Basic Examples

```ts
rgeom(3, 0.5, { seed: 1 }).length; // => 3
```

## See Also

[`geornd`](../b-h/geornd.md) is the MATLAB size form.
