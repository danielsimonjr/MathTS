# ForAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-logic/logic-cad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-logic/logic-cad.ts)

**Surfaces:** functions export

**Usage**

```ts
ForAll(vars: string | readonly string[], formula: string | SymValue, domain?: QuantifierDomain): boolean | string
```

**See Also:** [`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md) · [`Exists`](../e/Exists.md) · [`LogicalExpand`](../j-l/LogicalExpand.md) · [`isAlways`](../i-2/isAlways.md)
<!-- END GENERATED -->

Decide or eliminate a universal quantifier.

## Details

- `ForAll(vars, formula, domain?)` returns `true` or `false` for a closed sentence, and a quantifier-free condition on the free names for a formula with parameters.
- The domains and methods are those of `Exists`: `'Reals'` (default), `'Integers'`, `'PositiveReals'`, `'Complexes'`, and `'Booleans'`.
- Throws a RangeError when the formula holds functions that the domain does not support.

## Examples

### Basic Examples

```ts
ForAll('x', 'x^2 >= 0', 'Reals'); // => true
ForAll(['x', 'y', 'z'], 'x == 0 or x < 0', 'Reals'); // => false
```

## See Also

[`Exists`](../e/Exists.md), [`Resolve`](../r/Resolve.md), [`Reduce`](../r/Reduce.md), [`inDomain`](../i-1/inDomain.md).
