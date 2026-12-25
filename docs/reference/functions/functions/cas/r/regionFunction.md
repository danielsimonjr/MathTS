# regionFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
regionFunction(spec: string | ((...coords: number[]) => boolean), vars?: readonly string[]): RegionPredicate
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`rhs`](rhs.md)
<!-- END GENERATED -->

A membership predicate for a region formula.

## Details

- `regionFunction(formula, vars)` compiles the polynomial inequalities over the variables into a predicate on the coordinates: `(x, y, ...) => boolean`, false outside the domain or for non-finite coordinates.

## Examples

### Basic Examples

```ts
regionFunction('x^2 + y^2 < 1', ['x', 'y'])(0.5, 0.5); // => true
```

## See Also

[`CylindricalDecompositionFunction`](../c-1/CylindricalDecompositionFunction.md), [`inDomain`](../i-1/inDomain.md), [`Reduce`](Reduce.md).
