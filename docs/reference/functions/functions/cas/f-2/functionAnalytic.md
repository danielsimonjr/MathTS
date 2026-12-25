# functionAnalytic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/function-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/function-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
functionAnalytic(expr: string, variable?: string, domain: AnalysisDomain = 'reals'): boolean
```

**See Also:** [`functionBijective`](functionBijective.md) · [`functionContinuous`](functionContinuous.md) · [`functionConvexity`](functionConvexity.md) · [`functionDiscontinuities`](functionDiscontinuities.md) · [`functionMeromorphic`](../f-3/functionMeromorphic.md) · [`functionSurjective`](../f-3/functionSurjective.md)
<!-- END GENERATED -->

Whether a function is analytic.

## Details

- `functionAnalytic(expr, x)` is true when the expression has a convergent power series at every point of its real domain.

## Examples

### Basic Examples

```ts
functionAnalytic('exp(x)', 'x'); // => true
```

## See Also

[`functionContinuous`](functionContinuous.md), [`functionMeromorphic`](../f-3/functionMeromorphic.md), [`functionPoles`](../f-3/functionPoles.md).
