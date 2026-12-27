# splprep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/smoothing-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/smoothing-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
splprep(x: readonly SplineVectorInput[], options: SplprepOptions = {}): SplprepResult
```

**See Also:** [`generate_knots`](../g-h/generate_knots.md) · [`make_lsq_spline`](../m/make_lsq_spline.md) · [`make_smoothing_spline`](../m/make_smoothing_spline.md) · [`make_splprep`](../m/make_splprep.md) · [`make_splrep`](../m/make_splrep.md)
<!-- END GENERATED -->

FITPACK parametric-curve fit (SciPy `splprep`).

## Details

- `splprep(x, opts?)` fits one spline per coordinate of the point sequence on common knots under `sum (w |p - g(u)|^2) <= s`, returning `{ tck, u }` — the B-form tuple and the fitted parameter values.
- The options carry the weights, parameters, degree `k`, smoothing `s`, explicit knots and the periodic flag; more than `k` points are needed.

## Examples

### Basic Examples

Through four points, periodic:

```ts
splprep(
  [
    [0, 0],
    [1, 1],
    [2, 0],
    [3, 0],
  ],
  { s: 0, k: 1 }
).u.length; // => 2
```

## See Also

[`make_splprep`](../m/make_splprep.md) is the 1.18-named sibling, and [`splev`](../s-2/splev.md) evaluates the tuple.
