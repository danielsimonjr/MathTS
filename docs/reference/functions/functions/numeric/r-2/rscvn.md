# rscvn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/matlab-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/matlab-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
rscvn(points: readonly (readonly number[])[], tangents?: readonly (readonly number[])[]): RBForm
```

**See Also:** [`csaps`](../c-1/csaps.md) · [`cscvn`](../c-1/cscvn.md) · [`rpmak`](rpmak.md) · [`rsmak`](rsmak.md)
<!-- END GENERATED -->

Rational cubic spline curve through points (MATLAB `rscvn`).

## Details

- `rscvn(points)` fits the quadratic-rational (conic) spline curve through the planar or spatial point sequence with tangent continuity, returning a vector-valued `rB` form; each row of `points` is one point.
- The conic construction keeps circles conic-exact where a polynomial spline would wobble.

## Examples

### Basic Examples

A curve through three plane points:

```ts
rscvn([
  [0, 0],
  [1, 1],
  [2, 0],
]).form; // => 'rB'
```

## See Also

[`cscvn`](../c-1/cscvn.md) is the polynomial counterpart, and [`rsmak`](rsmak.md) presets standard shapes.
