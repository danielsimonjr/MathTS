# cscvn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/matlab-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/matlab-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
cscvn(points: readonly (readonly number[])[]): PPForm
```

**See Also:** [`csaps`](csaps.md) · [`rpmak`](../r-2/rpmak.md) · [`rscvn`](../r-2/rscvn.md) · [`rsmak`](../r-2/rsmak.md)
<!-- END GENERATED -->

Natural or periodic interpolating cubic spline curve through points (MATLAB `cscvn`).

## Details

- `cscvn(points)` fits a vector-valued cubic spline curve through the sequence of points, parameterized by centripetal chord length (step `sqrt(distance)`); each row of `points` is one point in `R^d`.
- When the first and last points coincide (within `1e-12`) the curve is periodic; otherwise natural (or clamped from two points), and consecutive coincident points are dropped.
- The result is a `PPForm` with `dim = d` whose breaks range over the parameter domain; evaluate with `fnval`.

## Examples

### Basic Examples

A curve through three plane points, dimension 2:

```ts
cscvn([
  [0, 0],
  [1, 1],
  [2, 0],
]).dim; // => 2
```

The curve passes through every point:

```ts
const curve = cscvn([
  [0, 0],
  [1, 1],
  [2, 0],
]);
fnval(curve, curve.breaks[1]); // => [1, 1]
```

## See Also

[`fnval`](../f-2/fnval.md) evaluates the returned form, [`csapi`](csapi.md) interpolates scalar data, and [`rsmak`](../r-2/rsmak.md) builds rational shape splines.
