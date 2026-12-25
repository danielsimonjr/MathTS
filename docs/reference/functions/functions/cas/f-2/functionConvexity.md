# functionConvexity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/function-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/function-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
functionConvexity(expr: string, variable?: string, domain: 'reals' | readonly [number, number] = 'reals'): FunctionConvexityResult
```

**See Also:** [`functionAnalytic`](functionAnalytic.md) · [`functionBijective`](functionBijective.md) · [`functionContinuous`](functionContinuous.md) · [`functionDiscontinuities`](functionDiscontinuities.md) · [`functionMeromorphic`](../f-3/functionMeromorphic.md) · [`functionSurjective`](../f-3/functionSurjective.md)
<!-- END GENERATED -->

The convexity of a function.

## Details

- `functionConvexity(expr, x)` returns `1` for a convex function, `-1` for a concave one and `0` on subintervals where neither holds; the exact convexity decision comes from the sign of the second derivative.

## Examples

### Basic Examples

```ts
functionConvexity('x^2', 'x'); // => 1
```

## See Also

[`FunctionMonotonicity`](FunctionMonotonicity.md), [`globalExtrema`](../g-h/globalExtrema.md), [`localExtrema`](../j-l/localExtrema.md).
