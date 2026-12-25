# GenericCylindricalDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/cell-decomposition/real-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/cell-decomposition/real-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
GenericCylindricalDecomposition(formula: SymInput | readonly SymInput[], vars: string | readonly string[]): GenericDecomposition
```

**See Also:** [`CylindricalDecompositionFunction`](../c-1/CylindricalDecompositionFunction.md) · [`SemialgebraicComponentInstances`](../s-1/SemialgebraicComponentInstances.md)
<!-- END GENERATED -->

The full-dimension part of the solution set, with the boundary surfaces.

## Details

- `GenericCylindricalDecomposition(formula, vars)` returns `{ region, boundary }`: the open cells where the formula holds (full dimension, rational sample points), and equations of the surfaces that hold the rest.
- The open cells have rational sample points, so this is much faster than `CylindricalDecomposition`.
- `vars` gives the order of the decomposition (at most 10 variables with roots and absolute values).
- Throws a RangeError when the formula holds other functions or other names.

## Examples

### Basic Examples

```ts
GenericCylindricalDecomposition('x^2 + y^2 <= 1', ['x', 'y']); // => { region: '-1 < x && x < 1 && -sqrt(1 - x^2) < y && y < sqrt(1 - x^2)', boundary: 'x - 1 == 0 || x + 1 == 0 || x^2 + y^2 - 1 == 0' }
```

## See Also

[`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md), [`CylindricalDecompositionFunction`](../c-1/CylindricalDecompositionFunction.md), [`Resolve`](../r/Resolve.md).
