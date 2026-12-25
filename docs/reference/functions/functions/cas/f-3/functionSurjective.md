# functionSurjective

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/function-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/function-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
functionSurjective(expr: string, variable?: string, domain: 'reals' | readonly [number, number] = 'reals', codomain: 'reals' | 'positiveReals' | 'nonNegativeReals' | readonly [number, number] = 'reals'): boolean
```

**See Also:** [`functionAnalytic`](../f-2/functionAnalytic.md) · [`functionBijective`](../f-2/functionBijective.md) · [`functionContinuous`](../f-2/functionContinuous.md) · [`functionConvexity`](../f-2/functionConvexity.md) · [`functionDiscontinuities`](../f-2/functionDiscontinuities.md) · [`functionMeromorphic`](functionMeromorphic.md)
<!-- END GENERATED -->

Whether a function maps onto the reals.

## Details

- `functionSurjective(expr, x)` is true when the function takes every real value on its real domain; a quadratic that misses half of them is not.

## Examples

### Basic Examples

```ts
functionSurjective('x^2', 'x'); // => false
```

## See Also

[`functionBijective`](../f-2/functionBijective.md), [`Solve`](../s-1/Solve.md), [`finverse`](../f-2/finverse.md).
