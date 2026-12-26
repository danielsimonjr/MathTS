# spcrv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
spcrv(c: readonly (readonly number[])[], k?: number, maxpnt?: number): number[][]
spcrv(c: SplineVectorInput, k?: number, maxpnt?: number): number[]
spcrv(c: SplineVectorInput | readonly (readonly number[])[], k = 4, maxpnt = 100): number[] | number[][]
```

**See Also:** [`Binterp`](../b-1/Binterp.md) · [`make_interp_spline`](../m/make_interp_spline.md) · [`spap2`](spap2.md) · [`spapi`](spapi.md) · [`spaps`](spaps.md) · [`splev`](splev.md) · [`splrep`](../s-3/splrep.md) · [`spmak`](../s-3/spmak.md)
<!-- END GENERATED -->

Lane-Riesenfeld subdivision curve (MATLAB `spcrv`).

## Details

- `spcrv(c, k?, maxpnt?)` smooths the control polygon `c` — one point per row or a 1-D vector — by midpoint subdivision of order `k` (default `4`) until at least `maxpnt` (default `100`) points accumulate.
- The output is the dense point list of the limit curve; at least two distinct control points are needed.

## Examples

### Basic Examples

Subdivide a three-point polygon:

```ts
spcrv(
  [
    [0, 1, 2],
    [0, 1, 0],
  ],
  3
).length; // => 129
```

## See Also

[`cscvn`](../c-1/cscvn.md) interpolates through points instead, and [`fnval`](../f-2/fnval.md) evaluates built forms.
