# CylindricalDecompositionFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/cell-decomposition/real-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/cell-decomposition/real-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
CylindricalDecompositionFunction(formula: SymInput | readonly SymInput[], vars: string | readonly string[]): CylindricalDecompositionFunctionResult
```

**See Also:** [`GenericCylindricalDecomposition`](../g-h/GenericCylindricalDecomposition.md) · [`SemialgebraicComponentInstances`](../s-1/SemialgebraicComponentInstances.md)
<!-- END GENERATED -->

The cylindrical decomposition of a system as a membership test.

## Details

- `CylindricalDecompositionFunction(formula, vars)` returns a record with `variables`, one condition string per group of cells in `cells`, a `contains(...values)` membership test, and the cylindrical formula through `String(result)`.
- `contains` takes exact coordinates: numbers, fractions or constants such as `'sqrt(2)'`; a decimal number stands for its decimal digits.
- Throws a RangeError when the formula holds other functions or names outside `vars`.

## Examples

### Basic Examples

```ts
const f = CylindricalDecompositionFunction('x^2 + y^2 <= 1', ['x', 'y']);
f.contains('3/5', '4/5'); // => true
f.contains(1, 1); // => false
String(f); // => '-1 <= x && x <= 1 && -sqrt(1 - x^2) <= y && y <= sqrt(1 - x^2)'
```

## See Also

[`CylindricalDecomposition`](CylindricalDecomposition.md), [`GenericCylindricalDecomposition`](../g-h/GenericCylindricalDecomposition.md), [`SemialgebraicComponentInstances`](../s-1/SemialgebraicComponentInstances.md).
