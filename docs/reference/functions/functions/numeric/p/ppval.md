# ppval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/ppoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/ppoly.ts)

**Surfaces:** functions export

**Usage**

```ts
ppval(pp: PPForm | PPoly, xx: number): number | number[]
ppval(pp: PPForm | PPoly, xx: SplineVectorInput): number[] | number[][]
ppval(pp: PPForm2D, xx: readonly [number, number] | readonly [SplineVectorInput, SplineVectorInput]): number | number[][]
ppval(pp: PPForm | PPForm2D | PPoly, xx: | number | SplineVectorInput | readonly [number, number] | readonly [SplineVectorInput, SplineVectorInput]): number | number[] | number[][]
```

**See Also:** [`mkpp`](../m/mkpp.md) · [`ppmak`](ppmak.md) · [`unmkpp`](../t-w/unmkpp.md)
<!-- END GENERATED -->

Evaluate a piecewise-polynomial form (MATLAB `ppval`).

## Details

- `ppval(pp, xx)` evaluates the `pp` form at the query point or points, picking the piece by binary search in the breaks; a matrix query evaluates elementwise for vector-valued (`dim > 1`) forms.
- Outside the breaks the form's extrapolation flag governs; `fnval` is the form-agnostic entry.

## Examples

### Basic Examples

The interpolant of `x^2` at the midpoint:

```ts
ppval(csapi([0, 1, 2], [0, 1, 4]), 0.5); // => 0.25
```

## See Also

`mkpp` builds forms by hand, and [`fnval`](../f-2/fnval.md) evaluates any spline form.
