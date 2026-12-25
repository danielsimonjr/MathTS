# subtractSides

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
subtractSides(eq1: string, eq2OrTerm: string): string
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](../r/regionFunction.md)
<!-- END GENERATED -->

Subtract from both sides of a relation.

## Details

- `subtractSides(eq, term)` subtracts the term, or both sides of the second relation, from both sides; the result is simplified and the inequality keeps its direction.

## Examples

### Basic Examples

```ts
subtractSides('x + 1 = 3', '1'); // => 'x = 2'
addSides('x <= 2', '-1'); // => 'x - 1 <= 1'
```

### See Also

`[addSides](../a-1/addSides.md)`, `[multiplySides](../m/multiplySides.md)`, `[divideSides](../d-2/divideSides.md)`
