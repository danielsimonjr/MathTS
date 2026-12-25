# CylindricalDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-logic/logic-cad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-logic/logic-cad.ts)

**Surfaces:** functions export

**Usage**

```ts
CylindricalDecomposition(formula: string | SymValue, vars: string | readonly string[]): string
```

**See Also:** [`Exists`](../e/Exists.md) · [`ForAll`](../f-1/ForAll.md) · [`LogicalExpand`](../j-l/LogicalExpand.md) · [`isAlways`](../i-2/isAlways.md)
<!-- END GENERATED -->

The solution set of a system of polynomial inequalities as a cylindrical formula.

## Details

- `CylindricalDecomposition(formula, vars)` returns bounds for the first variable, then bounds for the second in terms of the first, and so on; `'true'` or `'false'` for a decided formula.
- The decomposition is exact (projection with McCallum's or Hong's operator, sample points in number fields).
- A side can hold rational functions, roots, absolute values, algebraic numbers, and at most one of `pi` and `e`. A bound is a rational function, a quadratic formula, or `Root([c0, c1, ...], k)`, the `k`-th real root of the coefficient list.
- A relation does not hold where a side is not real.
- `vars` fixes the order of the decomposition (at most 10 variables with roots and absolute values).
- Throws a RangeError for other functions, names that are not in `vars`, or a system the exact kernel does not support.

## Examples

### Basic Examples

```ts
CylindricalDecomposition('x^3 - x > 0', 'x'); // => '-1 < x && x < 0 || x > 1'
CylindricalDecomposition('x^2 + y^2 <= 1', ['x', 'y']); // => '-1 <= x && x <= 1 && -sqrt(1 - x^2) <= y && y <= sqrt(1 - x^2)'
```

## See Also

[`GenericCylindricalDecomposition`](../g-h/GenericCylindricalDecomposition.md), [`Resolve`](../r/Resolve.md), [`Reduce`](../r/Reduce.md).
