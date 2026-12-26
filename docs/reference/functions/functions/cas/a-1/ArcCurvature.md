# ArcCurvature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/symbolic-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/symbolic-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
ArcCurvature(curve: SymInput | readonly SymInput[], variable: string, chart = 'Cartesian'): string
```

**See Also:** [`Normalize`](../n-o/Normalize.md) · [`hessian`](../g-h/hessian.md) · [`potential`](../p-q/potential.md) · [`vectorPotential`](../t-z/vectorPotential.md)
<!-- END GENERATED -->

The curvature of a parametric curve in any dimension.

## Details

- `ArcCurvature(curve, variable, chart?)` computes |r' ∧ r''| / |r'|³ for the curve `(x(t), y(t), ...)`; for one expression the curve is its graph.
- A single expression `f` means the plane curve `(x, f(x))`, or `r = f(t)` with `'Polar'`, where the curvature is not negative.
- `chart` picks the coordinate system: `'Cartesian'` (default), `'Polar'`, `'Cylindrical'` or `'Spherical'` (radius, polar angle, azimuth).
- Throws a RangeError for an unknown chart, a wrong number of coordinates, or a curve that is a point.

## Examples

### Basic Examples

```ts
ArcCurvature(['a*cos(t)', 'a*sin(t)', 'b*t'], 't'); // => 'abs(a) / (a^2 + b^2)'
ArcCurvature('x^2', 'x'); // => '2 / (4 * x^2 + 1)^(3 / 2)'
```

### Properties and Relations

```ts
ArcCurvature(['cos(t)', 'sin(t)'], 't'); // => '1'
```

## See Also

[`D`](../d-1/D.md) differentiates symbolic expressions, and [`Normalize`](../n-o/Normalize.md) divides a vector by its norm.
