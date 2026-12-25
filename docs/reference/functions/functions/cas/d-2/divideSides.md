# divideSides

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
divideSides(eq1: string, eq2OrDivisor: string, assumptions?: AssumptionInput): string
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`between`](../b/between.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](../r/regionFunction.md) · [`rhs`](../r/rhs.md)
<!-- END GENERATED -->

Divide both sides of a relation.

## Details

- `divideSides(eq, divisor)` divides both sides by the divisor string or by both sides of a second relation; `assumptions` decide the sign flips for inequalities.

## Examples

### Basic Examples

```ts
divideSides('a*x = b', 'x'); // => 'a = b/x'
```

## See Also

[`multiplySides`](../m/multiplySides.md), [`addSides`](../a-1/addSides.md), [`strictInequalities`](../s-1/strictInequalities.md).
