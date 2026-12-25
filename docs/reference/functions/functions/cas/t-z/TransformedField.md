# TransformedField

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/transformed-field.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/transformed-field.ts)

**Surfaces:** functions export

**Usage**

```ts
TransformedField(from: FieldChart, to: FieldChart, field: readonly SymInput[], fromVars: readonly string[], toVars: readonly string[]): string[]
TransformedField(from: FieldChart, to: FieldChart, field: string, fromVars: readonly string[], toVars: readonly string[]): string
TransformedField(from: FieldChart, to: FieldChart, field: SymInput | readonly SymInput[], fromVars: readonly string[], toVars: readonly string[]): string | string[]
```

<!-- END GENERATED -->

A field in other coordinates.

## Details

- `TransformedField(from, to, field, fromVars, toVars)` rewrites the field in the new coordinate system; a scalar field changes its variables only, and a vector field also rotates its components into the orthonormal basis. Spherical coordinates are radius, polar angle and azimuth; cylindrical are radius, azimuth and height; radii count as not negative.

## Examples

### Basic Examples

```ts
TransformedField('Polar', 'Cartesian', 'r^2*cos(t)', ['r', 't'], ['x', 'y']); // => 'x * sqrt(x^2 + y^2)'
TransformedField('Cartesian', 'Polar', ['-y', 'x'], ['x', 'y'], ['r', 't']); // => ['0', 'r']
```

### See Also

`[ArcCurvature](../a-1/ArcCurvature.md)`, `[curl](../c-2/curl.md)`, `[divergence](../d-2/divergence.md)`
