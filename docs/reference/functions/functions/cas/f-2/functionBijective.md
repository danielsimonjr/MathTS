# functionBijective

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/function-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/function-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
functionBijective(expr: string, variable?: string, domain: 'reals' | readonly [number, number] = 'reals', codomain: 'reals' | 'positiveReals' | 'nonNegativeReals' | readonly [number, number] = 'reals'): boolean
```

**See Also:** [`functionAnalytic`](functionAnalytic.md) · [`functionContinuous`](functionContinuous.md) · [`functionConvexity`](functionConvexity.md) · [`functionDiscontinuities`](functionDiscontinuities.md) · [`functionMeromorphic`](../f-3/functionMeromorphic.md) · [`functionSurjective`](../f-3/functionSurjective.md)
<!-- END GENERATED -->

Whether a function is bijective on the reals.

## Details

- `functionBijective(expr, x)` is true when the function maps the reals one-to-one onto the reals.

## Examples

### Basic Examples

```ts
functionBijective('x^3', 'x'); // => true
```

## See Also

[`functionSurjective`](../f-3/functionSurjective.md), [`Solve`](../s-1/Solve.md), [`finverse`](finverse.md).
