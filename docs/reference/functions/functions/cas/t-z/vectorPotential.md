# vectorPotential

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/symbolic-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/symbolic-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
vectorPotential(field: readonly SymInput[], vars: readonly string[]): [string, string, string] | null
```

**See Also:** [`ArcCurvature`](../a-1/ArcCurvature.md) · [`Normalize`](../n-o/Normalize.md) · [`hessian`](../g-h/hessian.md) · [`potential`](../p-q/potential.md)
<!-- END GENERATED -->

The vector potential of a divergence-free field.

## Details

- `vectorPotential(field, vars)` finds the components `A` with `curl(A) = field` for a 3-component field and three variables; it returns `null` when the divergence of the field is not 0 or there is no closed form.

## Examples

### Basic Examples

```ts
vectorPotential([0, 0, '2*y'], ['x', 'y', 'z']); // => ['-y^2', '0', '0']
```

### See Also

`[potential](../p-q/potential.md)`, `[curl](../c-2/curl.md)`, `[divergence](../d-2/divergence.md)`
