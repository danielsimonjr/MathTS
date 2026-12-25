# NLineIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/curve-surface-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/curve-surface-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
NLineIntegrate(field: SymInput | readonly SymInput[], vars: readonly string[], curve: CurveInput): number
```

**See Also:** [`Area`](../a-1/Area.md) · [`LineIntegrate`](../j-l/LineIntegrate.md) · [`NSurfaceIntegrate`](NSurfaceIntegrate.md) · [`SurfaceIntegrate`](../s-1/SurfaceIntegrate.md) · [`Volume`](../t-z/Volume.md)
<!-- END GENERATED -->

The line integral of a field by adaptive quadrature.

## Details

- `NLineIntegrate(field, vars, curve)` evaluates the curve integral `∫ f ds` or `∫ F·dr` numerically; the curve follows the forms of `LineIntegrate`, without free parameters.
- Throws a TypeError when a symbol has no value.

## Examples

### Basic Examples

```ts
NLineIntegrate(['x*y', 'y'], ['x', 'y'], { r: ['cos(t)', 't^2'], t: ['t', 0, 1] }); // => 0.34565728872518575
NLineIntegrate(1, ['x', 'y'], { type: 'circle', radius: 1 }); // => 6.283185307179568
```

## See Also

[`LineIntegrate`](../j-l/LineIntegrate.md), [`NSurfaceIntegrate`](NSurfaceIntegrate.md), [`SurfaceIntegrate`](../s-1/SurfaceIntegrate.md).
