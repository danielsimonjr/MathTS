# addSides

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
addSides(eq1: string, eq2OrTerm: string): string
```

**See Also:** [`applySides`](applySides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](../r/regionFunction.md) · [`rhs`](../r/rhs.md)
<!-- END GENERATED -->

Add to both sides of an equation or inequality.

## Details

- `addSides(eq1, eq2OrTerm)` adds the term, or both sides of the second relation, to both sides of the first; the result is simplified.
- Both arguments are strings; the relation keeps its direction for inequalities.

## Examples

### Basic Examples

```ts
addSides('x + 1 = 3', 'x - 1'); // => '2*x = x + 2'
addSides('x <= 2', 'y = 1'); // => 'x + y <= 3'
```

## See Also

[`subtractSides`](../s-2/subtractSides.md), [`multiplySides`](../m/multiplySides.md), [`divideSides`](../d-2/divideSides.md).
