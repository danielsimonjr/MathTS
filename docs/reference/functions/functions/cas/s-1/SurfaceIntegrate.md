# SurfaceIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/curve-surface-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/curve-surface-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
SurfaceIntegrate(field: SymInput | readonly SymInput[], vars: readonly string[], surface: SurfaceInput): string
```

**See Also:** [`Area`](../a-1/Area.md) · [`LineIntegrate`](../j-l/LineIntegrate.md) · [`NLineIntegrate`](../n-o/NLineIntegrate.md) · [`NSurfaceIntegrate`](../n-o/NSurfaceIntegrate.md) · [`Volume`](../t-z/Volume.md)
<!-- END GENERATED -->

The integral of a field over a surface.

## Details

- `SurfaceIntegrate(field, vars, surface)` computes `∫ f dS` for a scalar field or `∫ F·dS` for a vector field (three components), in closed form.
- The surface is a parametric record `{ r, u, v }` with two parameters, or a named surface such as `{ type: 'sphere', radius }`.
- Returns a closed form, a number text, or an `integral(...)` marker when parameters stay without a closed form.

## Examples

### Basic Examples

```ts
SurfaceIntegrate(1, ['x', 'y', 'z'], { type: 'sphere', radius: 'R' }); // => '4 * pi * R^2'
```

## See Also

[`NSurfaceIntegrate`](../n-o/NSurfaceIntegrate.md), [`LineIntegrate`](../j-l/LineIntegrate.md), [`Volume`](../t-z/Volume.md).
