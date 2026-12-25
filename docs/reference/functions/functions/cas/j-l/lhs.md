# lhs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
lhs(eq: string): string
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](../r/regionFunction.md) · [`rhs`](../r/rhs.md)
<!-- END GENERATED -->

The left side of a relation.

## Details

- `lhs(eq)` returns the left-hand side of an equation or inequality string as an expression.

## Examples

### Basic Examples

```ts
lhs('a = b'); // => 'a'
```

## See Also

[`rhs`](../r/rhs.md), [`addSides`](../a-1/addSides.md), [`applySides`](../a-1/applySides.md).
