# newknt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
newknt(f: PPForm | PPoly, newl?: number): number[]
```

**See Also:** [`aptknt`](../a/aptknt.md) · [`augknt`](../a/augknt.md) · [`aveknt`](../a/aveknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2brk`](../j-k/knt2brk.md) · [`knt2mlt`](../j-k/knt2mlt.md) · [`optknt`](../o/optknt.md)
<!-- END GENERATED -->

Adaptive knot redistribution of a spline (MATLAB `newknt`).

## Details

- `newknt(f, maxorder?)` equidistributes the estimated `maxorder`-th-derivative curvature of the spline `f` across a new knot list, returning the new knots for a refit of the same order.
- The output has one more knot than the input per refinement choice of the module; use it with [`spap2`](../s-2/spap2.md) or another least-squares builder to refit.

## Examples

### Basic Examples

Redistribute a cubic's knots, one interior knot at a third of the range:

```ts
newknt(csapi([0, 1, 2, 3, 4], [0, 1, 4, 9, 16]), 3); // => [0, 0, 0, 0, 1.3333333333333333, 2.6666666666666665, 4, 4, 4, 4]
```

## See Also

[`ppval`](../p/ppval.md)-style refits consume the result, and [`generate_knots`](../g-h/generate_knots.md) searches knots bottom-up.
