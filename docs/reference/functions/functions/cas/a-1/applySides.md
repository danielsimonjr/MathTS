# applySides

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
applySides(fn: string | ((side: string) => string), eq: string): string
```

**See Also:** [`addSides`](addSides.md) · [`between`](../b/between.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](../r/regionFunction.md) · [`rhs`](../r/rhs.md)
<!-- END GENERATED -->

Apply a function to both sides of a relation.

## Details

- `applySides(fn, eq)` applies the named function or the callback to both sides and returns the transformed relation as text.
- The name is kept symbolic: `applySides('square', 'x^2 = 4')` writes `square(...)` on both sides rather than computing.

## Examples

### Basic Examples

```ts
applySides('square', 'x^2 = 4'); // => 'square(x^2) = square(4)'
```

## See Also

[`addSides`](addSides.md), [`multiplySides`](../m/multiplySides.md), [`divideSides`](../d-2/divideSides.md).
