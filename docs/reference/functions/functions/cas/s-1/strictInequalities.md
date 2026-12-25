# strictInequalities

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
strictInequalities(expr: string, strict = true): string
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](../r/regionFunction.md)
<!-- END GENERATED -->

Move an inequality chain to strict or relaxed form.

## Details

- `strictInequalities(expr, strict?)` rewrites the inequalities of `expr`: with `strict: true` (default) the non-strict ends become strict, and with `false` the strict ends become non-strict.

## Examples

### Basic Examples

```ts
strictInequalities('x <= 1'); // => 'x < 1'
strictInequalities('x < 1', false); // => 'x <= 1'
```

## See Also

[`isStrictInequality`](../i-2/isStrictInequality.md), [`between`](../b/between.md), [`Reduce`](../r/Reduce.md).
