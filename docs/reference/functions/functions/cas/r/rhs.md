# rhs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
rhs(eq: string): string
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](regionFunction.md)
<!-- END GENERATED -->

The right side of a relation.

## Details

- `rhs(eq)` returns the right-hand side of an equation or inequality string as an expression.

## Examples

### Basic Examples

```ts
rhs('a = b'); // => 'b'
```

## See Also

[`lhs`](../j-l/lhs.md), [`addSides`](../a-1/addSides.md), [`subtractSides`](../s-2/subtractSides.md).
