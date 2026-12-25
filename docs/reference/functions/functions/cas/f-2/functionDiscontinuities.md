# functionDiscontinuities

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/function-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/function-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
functionDiscontinuities(expr: string, variable?: string, domain: AnalysisDomain = 'reals'): FunctionDiscontinuitiesResult
```

**See Also:** [`functionAnalytic`](functionAnalytic.md) · [`functionBijective`](functionBijective.md) · [`functionContinuous`](functionContinuous.md) · [`functionConvexity`](functionConvexity.md) · [`functionMeromorphic`](../f-3/functionMeromorphic.md) · [`functionSurjective`](../f-3/functionSurjective.md)
<!-- END GENERATED -->

The discontinuities of a function.

## Details

- `functionDiscontinuities(expr, x)` returns `{ variable, points, conditions, isEverywhereContinuous }`: the exact points where the function jumps, the conditions that describe them, and the continuous flag.

## Examples

### Basic Examples

```ts
functionDiscontinuities('1/x', 'x'); // => { variable: 'x', points: [0], conditions: ['x = 0'], isEverywhereContinuous: false }
```

## See Also

[`discontPoints`](../d-2/discontPoints.md), [`functionContinuous`](functionContinuous.md), [`isContinuous`](../i-2/isContinuous.md).
