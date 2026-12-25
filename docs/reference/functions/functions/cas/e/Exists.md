# Exists

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-logic/logic-cad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-logic/logic-cad.ts)

**Surfaces:** functions export

**Usage**

```ts
Exists(vars: string | readonly string[], formula: string | SymValue, domain?: QuantifierDomain): boolean | string
```

**See Also:** [`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md) · [`ForAll`](../f-1/ForAll.md) · [`LogicalExpand`](../j-l/LogicalExpand.md) · [`isAlways`](../i-2/isAlways.md)
<!-- END GENERATED -->

Decide or eliminate an existential quantifier.

## Details

- `Exists(vars, formula, domain?)` returns `true` or `false` for a closed sentence, and a quantifier-free condition on the free names for a formula with parameters.
- The domain is `'Reals'` (default), `'Integers'`, `'PositiveReals'`, `'Complexes'`, `'Booleans'`, or a symbolic domain object. Over `Reals` the decision comes from an exact cylindrical decomposition; over `Complexes` from algebraic elimination of equations and inequations; over `Integers` from a decision when the formula holds one variable and no free name; over `Booleans` from a truth-table expansion.
- `formula` holds relations joined by `&&`, `||`, `!`, `=>`, `<=>`.
- Throws a RangeError when the formula holds functions that the domain does not support.

## Examples

### Basic Examples

```ts
Exists('x', 'x^2 < 0', 'Reals'); // => false
Exists('x', 'x^2 = 2', 'Reals'); // => true
```

## See Also

[`ForAll`](../f-1/ForAll.md), [`Resolve`](../r/Resolve.md), [`Reduce`](../r/Reduce.md), [`inDomain`](../i-1/inDomain.md).
