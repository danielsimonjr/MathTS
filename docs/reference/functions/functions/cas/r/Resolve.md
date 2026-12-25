# Resolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/cell-decomposition/resolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/cell-decomposition/resolve.ts)

**Surfaces:** functions export

**Usage**

```ts
Resolve(formula: SymInput, domain: QuantifierDomain = 'Reals'): boolean | string
```

<!-- END GENERATED -->

Eliminate the quantifiers of a formula.

## Details

- `Resolve(formula, domain?)` decides the quantified formula and returns `true` or `false` when no free name is left, else the quantifier-free formula in the free names.
- Domain rules: `'Reals'` (default) relations between rational functions through an exact cylindrical decomposition, with the answer in the order the free names occur; `'PositiveReals'` the same with positive quantified variables; `'Complexes'` polynomial equations and inequations (`==`, `!=`); `'Integers'` one quantified variable and no free name; `'Booleans'` names stand for truth values.
- The formula holds quantifiers `Exists(...)` and `ForAll(...)` around relations joined by `&&`, `||`, `!`.
- Throws a RangeError when the formula has a kind that the domain does not support.

## Examples

### Basic Examples

```ts
Resolve('Exists(x, x^2 + b*x + c == 0)'); // => 'c <= b^2/4'
Resolve('ForAll(x, Exists(y, y > x))'); // => true
Resolve('Exists(x, a*x + b == 0)', 'Complexes'); // => 'b == 0 || a != 0'
```

## See Also

[`ForAll`](../f-1/ForAll.md), [`Exists`](../e/Exists.md), [`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md), [`Reduce`](Reduce.md).
