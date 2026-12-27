# make_lsq_spline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/smoothing-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/smoothing-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
make_lsq_spline(x: SplineVectorInput, y: SplineVectorInput, t: SplineVectorInput, k = 3, w?: SplineVectorInput): BSpline
```

**See Also:** [`generate_knots`](../g-h/generate_knots.md) · [`make_smoothing_spline`](make_smoothing_spline.md) · [`make_splprep`](make_splprep.md) · [`make_splrep`](make_splrep.md) · [`splprep`](../s-3/splprep.md)
<!-- END GENERATED -->

Least-squares spline on given knots (SciPy `make_lsq_spline`).

## Details

- `make_lsq_spline(x, y, t, k?, w?)` fits the degree-`k` (default `3`) B-spline on the full knot vector `t` to the samples by minimizing `sum (w * (y - g(x)))^2` with a banded QR factorization.
- The sites `x` must sit inside `[t[k], t[n]]`, `t` needs at least `2k + 2` knots, and weights default to `1`.
- The result is the `{ t, c, k }` B-form; `splev` evaluates it.

## Examples

### Basic Examples

Fit a cubic on two interior knots and read a value:

```ts
const s = make_lsq_spline(
  [0, 1, 2, 3, 4, 5, 6, 7],
  [0, 1, 4, 9, 16, 25, 36, 49],
  [0, 0, 0, 0, 4, 7, 7, 7, 7],
  3
);
splev(3, s); // => 8.999999999999996
```

## See Also

[`make_interp_spline`](make_interp_spline.md) interpolates instead, [`generate_knots`](../g-h/generate_knots.md) searches knots, and [`spap2`](../s-2/spap2.md) is the FITPACK sibling.
