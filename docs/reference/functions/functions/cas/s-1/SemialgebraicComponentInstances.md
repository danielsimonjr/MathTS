# SemialgebraicComponentInstances

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/cell-decomposition/real-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/cell-decomposition/real-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
SemialgebraicComponentInstances(formula: SymInput | readonly SymInput[], vars: string | readonly string[]): Array<Record<string, string>>
```

**See Also:** [`CylindricalDecompositionFunction`](../c-1/CylindricalDecompositionFunction.md) · [`GenericCylindricalDecomposition`](../g-h/GenericCylindricalDecomposition.md)
<!-- END GENERATED -->

One exact sample point per connected component of a solution set.

## Details

- `SemialgebraicComponentInstances(formula, vars)` returns one record of exact coordinates per component, or an empty list when there is no solution.
- The formula holds relations joined by `&&`, `||`, `!`, and `vars` holds at most 8 variables.
- Throws a RangeError when the formula is not a polynomial system in `vars`.

## Examples

### Basic Examples

```ts
SemialgebraicComponentInstances('x^2 > 2', 'x'); // => [{ x: '-3' }, { x: '3' }]
SemialgebraicComponentInstances('x^3 == 2', 'x'); // => [{ x: '2^(1/3)' }]
```

## See Also

[`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md), [`FindInstance`](../f-1/FindInstance.md), [`Resolve`](../r/Resolve.md).
