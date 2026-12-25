# isStrictInequality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
isStrictInequality(expr: string): boolean
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](../r/regionFunction.md) · [`rhs`](../r/rhs.md)
<!-- END GENERATED -->

Whether a relation is strictly an inequality.

## Details

- `isStrictInequality(expr)` is true when `expr` holds at least one `<` or `>` and no `<=`, `>=`, `=` or `==`, at the top level of the compound formula.

## Examples

### Basic Examples

```ts
isStrictInequality('x < 1'); // => true
isStrictInequality('x <= 1'); // => false
```

## See Also

[`strictInequalities`](../s-1/strictInequalities.md), [`between`](../b/between.md), [`Reduce`](../r/Reduce.md).
