# between

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/equations.ts)

**Surfaces:** functions export

**Usage**

```ts
between(bounds: ClosedInterval | readonly ClosedInterval[]): (x: number) => boolean
between(x: number, bounds: ClosedInterval | readonly ClosedInterval[]): boolean
between(expr: string, bounds: readonly [number | string, number | string]): string
between(first: number | string | ClosedInterval | readonly ClosedInterval[], second?: ClosedInterval | readonly ClosedInterval[] | readonly [number | string, number | string]): boolean | string | ((x: number) => boolean)
```

**See Also:** [`addSides`](../a-1/addSides.md) · [`applySides`](../a-1/applySides.md) · [`divideSides`](../d-2/divideSides.md) · [`isStrictInequality`](../i-2/isStrictInequality.md) · [`lhs`](../j-l/lhs.md) · [`multiplySides`](../m/multiplySides.md) · [`regionFunction`](../r/regionFunction.md) · [`rhs`](../r/rhs.md)
<!-- END GENERATED -->

Whether a value, or an expression, lies in an interval.

## Details

- `between(x, bounds)` is true when the number `x` lies in each interval of `bounds` (closed ends); `bounds` is one `[min, max]` pair or a list of them.
- `between(bounds)` returns the predicate `(x) => boolean` of that form.
- `between(expr, bounds)` builds the symbolic inequality string, with ends as numbers or exact text.

## Examples

### Basic Examples

```ts
between(2, [0, 3]); // => true
between([0, 3])(1.5); // => true
between('x', [0, '2*pi']); // => '0 <= x && x <= 2*pi'
```

## See Also

[`Reduce`](../r/Reduce.md), [`FunctionDomain`](../f-2/FunctionDomain.md), [`strictInequalities`](../s-1/strictInequalities.md).
