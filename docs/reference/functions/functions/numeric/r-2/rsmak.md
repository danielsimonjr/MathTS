# rsmak

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/matlab-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/matlab-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
rsmak(knots: SplineVectorInput, coefs: readonly (readonly number[])[]): RBForm
rsmak(shape: RsmakShape, radius?: number, center?: readonly [number, number], angles?: readonly [number, number]): RBForm
rsmak(knotsOrShape: SplineVectorInput | RsmakShape, coefsOrRadius?: readonly (readonly number[])[] | number, center: readonly [number, number] = [0, 0], angles: readonly [number, number] = [0, Math.PI / 2]): RBForm
```

**See Also:** [`csaps`](../c-1/csaps.md) · [`cscvn`](../c-1/cscvn.md) · [`rpmak`](rpmak.md) · [`rscvn`](rscvn.md)
<!-- END GENERATED -->

Rational spline shape constructor (MATLAB `rsmak`).

## Details

- `rsmak(knots, coefs)` builds a rational B-form from the knot vector and the `[dim + 1, number]` coefficient stack (last row the weights); the shape calls `rsmak('circle', radius?, center?)` and `rsmak('arc', radius?, center?, angles?)` preset the standard NURBS circles and arcs.

## Examples

### Basic Examples

A radius-2 circle as a rational B-form:

```ts
rsmak('circle', 2).dim; // => 2
```

A half-arc of the same radius:

```ts
rsmak('arc', 2, [0, 0], [0, Math.PI]).number; // => 5
```

## See Also

[`cscvn`](../c-1/cscvn.md) fits through points, and [`rpmak`](rpmak.md) is the piecewise-rational builder.
