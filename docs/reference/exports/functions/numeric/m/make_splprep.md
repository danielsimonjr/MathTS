# make_splprep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/smoothing-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/smoothing-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
make_splprep(x: readonly SplineVectorInput[], options: MakeSplprepOptions = {}): MakeSplprepResult
```

**See Also:** [`generate_knots`](../g-h/generate_knots.md) · [`make_lsq_spline`](make_lsq_spline.md) · [`make_smoothing_spline`](make_smoothing_spline.md) · [`make_splrep`](make_splrep.md) · [`splprep`](../s-3/splprep.md)
<!-- END GENERATED -->

Smoothing parametric spline curve (SciPy `make_splprep`).

## Details

- `make_splprep(x, options?)` fits one degree-`k` spline per coordinate of the point list on common knots under `sum (w^2 |p - g(u)|^2) <= s`, and returns `{ spl, u }` — the `BSplineCurve` and the parameter values of the data points.
- `options` carries the weights `w`, the given parameters `u` (or `ub`/`ue` bounds), the degree `k`, the smoothing `s`, explicit knots `t`, the cap `nest` and `bc_type` (periodic boundaries allowed).
- `x` must be a non-empty array of equal-length coordinate arrays.

## Examples

### Basic Examples

A smooth parametric arc through seven samples:

```ts
const phi = [0, 0.5, 1, 1.5, 2, 2.5, 3];
const r = make_splprep([phi.map(Math.cos), phi.map(Math.sin)]);
r.u.length; // => 7
r.spl.evaluate(1.5); // => [0.49889097642417646, -1.2367904529940854]
```

## See Also

[`make_splrep`](make_splrep.md) fits scalar data, and [`splprep`](../s-3/splprep.md) of the same module exposes the FITPACK naming.
