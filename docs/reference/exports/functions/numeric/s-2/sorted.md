# sorted

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
sorted(meshsites: SplineVectorInput, sites: SplineVectorInput): number[]
```

**See Also:** [`aptknt`](../a/aptknt.md) · [`augknt`](../a/augknt.md) · [`aveknt`](../a/aveknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2brk`](../j-k/knt2brk.md) · [`knt2mlt`](../j-k/knt2mlt.md) · [`newknt`](../n/newknt.md)
<!-- END GENERATED -->

Count mesh entries at or below each site (MATLAB `sorted`).

## Details

- `sorted(meshsites, sites)` returns, per sorted query site, how many mesh entries are `<=` it — the standard knot-span index helper.

## Examples

### Basic Examples

```ts
sorted([0, 1, 2], [0.5, 1.5]); // => [1, 2]
```

## See Also

[`spap2`](spap2.md) and the knot builders are its consumers.
