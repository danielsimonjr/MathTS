# functionContinuous

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/function-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/function-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
functionContinuous(expr: string, variable?: string, domain: AnalysisDomain = 'reals'): boolean
```

**See Also:** [`functionAnalytic`](functionAnalytic.md) · [`functionBijective`](functionBijective.md) · [`functionConvexity`](functionConvexity.md) · [`functionDiscontinuities`](functionDiscontinuities.md) · [`functionMeromorphic`](../f-3/functionMeromorphic.md) · [`functionSurjective`](../f-3/functionSurjective.md)
<!-- END GENERATED -->

Whether a function is continuous.

## Details

- `functionContinuous(expr, x)` is true when the function is continuous on its whole real domain.

## Examples

### Basic Examples

```ts
functionContinuous('x^2', 'x'); // => true
```

## See Also

[`isContinuous`](../i-2/isContinuous.md), [`functionDiscontinuities`](functionDiscontinuities.md), [`discontPoints`](../d-2/discontPoints.md).
