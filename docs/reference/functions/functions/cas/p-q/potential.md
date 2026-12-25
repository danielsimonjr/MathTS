# potential

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/symbolic-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/symbolic-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
potential(field: readonly SymInput[], vars: readonly string[], base?: readonly SymInput[]): string | null
```

**See Also:** [`ArcCurvature`](../a-1/ArcCurvature.md) · [`Normalize`](../n-o/Normalize.md) · [`hessian`](../g-h/hessian.md) · [`vectorPotential`](../t-z/vectorPotential.md)
<!-- END GENERATED -->

The scalar potential of a gradient field.

## Details

- `potential(field, vars, base?)` returns the potential `f` with `grad f = field`, or `null` when the field is no gradient or has no closed form here; `base` is a point where the potential is 0, and without it the constant is left out.

## Examples

### Basic Examples

```ts
potential(['y', 'x'], ['x', 'y']); // => 'x * y'
```

### See Also

`[vectorPotential](../t-z/vectorPotential.md)`, `[gradientSymbolic](../g-h/gradientSymbolic.md)`, `[LineIntegrate](../j-l/LineIntegrate.md)`
