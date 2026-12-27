# splev

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
splev(x: number, tck: TckInput, der?: number, ext?: 0 | 1 | 2 | 3): number
splev(x: SplineVectorInput, tck: TckInput, der?: number, ext?: 0 | 1 | 2 | 3): number[]
splev(x: number | SplineVectorInput, tck: TckInput, der = 0, ext: 0 | 1 | 2 | 3 = 0): number | number[]
```

**See Also:** [`Binterp`](../b-1/Binterp.md) · [`make_interp_spline`](../m/make_interp_spline.md) · [`spap2`](spap2.md) · [`spapi`](spapi.md) · [`spaps`](spaps.md) · [`spcrv`](spcrv.md) · [`splrep`](../s-3/splrep.md) · [`spmak`](../s-3/spmak.md)
<!-- END GENERATED -->

B-spline evaluation (SciPy `splev`).

## Details

- `splev(x, tck, der?)` evaluates the B-spline tuple at the query site or sites — `der` (default `0`) selects the derivative order; a matrix query evaluates elementwise for vector-valued forms.
- The MATLAB order is `(x, tck)`, the reverse of `bsplineEval`'s.

## Examples

### Basic Examples

The antiderivative evaluates the cubic:

```ts
splev(0.5, { t: [0, 0, 0, 0, 1, 1, 1, 1], c: [0, 0, 0, 0.3333333333333333], k: 3 }); // => 0.041666666666666664
```

## See Also

[`bsplineEval`](../b-1/bsplineEval.md) runs the same tuple with the arguments swapped, and [`spalde`](spalde.md) gives the full derivative list.
