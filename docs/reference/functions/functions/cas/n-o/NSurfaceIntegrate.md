# NSurfaceIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/curve-surface-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/curve-surface-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
NSurfaceIntegrate(field: SymInput | readonly SymInput[], vars: readonly string[], surface: SurfaceInput): number
```

**See Also:** [`Area`](../a-1/Area.md) · [`LineIntegrate`](../j-l/LineIntegrate.md) · [`NLineIntegrate`](NLineIntegrate.md) · [`SurfaceIntegrate`](../s-1/SurfaceIntegrate.md) · [`Volume`](../t-z/Volume.md)
<!-- END GENERATED -->

The surface integral of a field by nested adaptive quadrature.

## Details

- `NSurfaceIntegrate(field, vars, surface)` evaluates the surface integral numerically; the surface follows the forms of `SurfaceIntegrate`, without free parameters.
- The field is one expression, or three components.
- Throws a TypeError when a symbol has no value.

## Examples

### Basic Examples

```ts
NSurfaceIntegrate('x^2', ['x', 'y', 'z'], { type: 'sphere', radius: 1 }); // => 4.188790204786366
```

## See Also

[`SurfaceIntegrate`](../s-1/SurfaceIntegrate.md), [`NLineIntegrate`](NLineIntegrate.md), [`Volume`](../t-z/Volume.md).
