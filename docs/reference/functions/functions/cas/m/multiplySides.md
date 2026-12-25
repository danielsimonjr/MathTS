# multiplySides

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
multiplySides(eq1: string, eq2OrFactor: string, assumptions?: AssumptionInput): string
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`regionFunction`](../r/regionFunction.md) · [`rhs`](../r/rhs.md)
<!-- END GENERATED -->

Multiply both sides of a relation.

## Details

- `multiplySides(eq, factor)` multiplies both sides by the factor (a string) or by both sides of a second relation; `assumptions` decide the sign flips for inequalities.
- The factor can be a symbolic value; a numeric factor is given as text (`'3'`).

## Examples

### Basic Examples

```ts
multiplySides('x = 2', '3'); // => '3*x = 6'
```

## See Also

[`divideSides`](../d-2/divideSides.md), [`addSides`](../a-1/addSides.md), [`subtractSides`](../s-2/subtractSides.md).
