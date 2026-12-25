# LineIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/curve-surface-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/curve-surface-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
LineIntegrate(field: SymInput | readonly SymInput[], vars: readonly string[], curve: CurveInput): string
```

**See Also:** [`Area`](../a-1/Area.md) · [`NLineIntegrate`](../n-o/NLineIntegrate.md) · [`NSurfaceIntegrate`](../n-o/NSurfaceIntegrate.md) · [`SurfaceIntegrate`](../s-1/SurfaceIntegrate.md) · [`Volume`](../t-z/Volume.md)
<!-- END GENERATED -->

The integral of a field along a curve.

## Details

- `LineIntegrate(field, vars, curve)` integrates `∫ f ds` for a scalar field (one expression) or `∫ F·dr` for a vector field (one component per variable).
- `curve` is `{ r, t: [name, from, to] }`, `{ type: 'circle', radius, center? }`, or the vertices of a polygonal line.
- Returns a closed form; the text of a number when there is none; an `integral(...)` marker when parameters are left without a closed form.
- Throws a RangeError when the numbers of coordinates differ or the integral does not converge.

## Examples

### Basic Examples

```ts
LineIntegrate(['-y', 'x'], ['x', 'y'], { type: 'circle', radius: 'R' }); // => '2 * pi * R^2'
LineIntegrate(
  'x*y',
  ['x', 'y'],
  [
    [0, 0],
    [1, 1],
  ]
); // => 'sqrt(2) / 3'
```

## See Also

[`SurfaceIntegrate`](../s-1/SurfaceIntegrate.md), [`Area`](../a-1/Area.md), [`NLineIntegrate`](../n-o/NLineIntegrate.md).
