# generate_knots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/smoothing-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/smoothing-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
generate_knots(x: SplineVectorInput, y: SplineVectorInput | readonly SplineVectorInput[], options: GenerateKnotsOptions = {}): number[][]
```

**See Also:** [`make_lsq_spline`](../m/make_lsq_spline.md) · [`make_smoothing_spline`](../m/make_smoothing_spline.md) · [`make_splprep`](../m/make_splprep.md) · [`make_splrep`](../m/make_splrep.md) · [`splprep`](../s-3/splprep.md)
<!-- END GENERATED -->

Knot vectors of an adaptive least-squares spline fit (SciPy `generate_knots`).

## Details

- `generate_knots(x, y, options?)` grows the interior knots of a least-squares spline where the residual is largest and returns every knot vector tried, in order, until the residual reaches `s` or the spline interpolates.
- SciPy exposes a generator; this entry returns the array of all knot vectors, each usable with [`spap2`](../s-2/spap2.md).
- `options` carries the weights `w`, the interval `xb`/`xe`, the degree `k`, the target `s`, the knot cap `nest` and the boundary conditions `bc_type`.

## Examples

### Basic Examples

The first (and for a quadratic, only) knot vector of an exact parabola fit:

```ts
generate_knots([0, 1, 2, 3, 4], [0, 1, 4, 9, 16]); // => [[0, 0, 0, 0, 2, 4, 4, 4, 4]]
```

## See Also

[`spap2`](../s-2/spap2.md) fits the least-squares spline on these knots, and [`newknt`](../n/newknt.md) refines from a single fit.
