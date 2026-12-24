# scoreFront

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/pareto-front.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/pareto-front.ts)

**Surfaces:** functions export

**Usage**

```ts
scoreFront<T>(front: readonly FrontCandidate<T>[], options?: { lossScale?: 'log' | 'linear' }): ScoredCandidate<T>[]
```

**See Also:** [`paretoFront`](paretoFront.md) · [`selectFrontModel`](selectFrontModel.md)
<!-- END GENERATED -->

Complexity-tradeoff score for each row of a Pareto front.

## Details

- Walks the array in the order given; it neither sorts nor drops rows, and the first row always scores `0`.
- On the `'log'` scale (default) each later row with `loss > 0` scores `-Math.log(loss / previousLoss) / (complexity - previousComplexity)`; a `loss <= 0` row scores `+Infinity`. On the `'linear'` scale each later row scores `-(loss - previousLoss) / (complexity - previousComplexity)` (PySR's `-dLoss / dComplexity`), valid for zero and negative losses directly.
- A zero complexity gap is IEEE division, so the score can be `NaN` or an infinity; there is no special case. Any other `lossScale` string throws `ParetoFrontError`.

## Examples

### Basic Examples

```ts
const front = paretoFront([
  { loss: 0.5, complexity: 1, item: 'A' },
  { loss: 0.1, complexity: 3, item: 'B' },
]);
scoreFront(front)[0].score; // => 0
scoreFront(front)[1].score; // => 0.8047189562170501
scoreFront(front, { lossScale: 'linear' })[1].score; // => 0.2
```

## See Also

[`paretoFront`](paretoFront.md) grows the front, and [`selectFrontModel`](selectFrontModel.md) picks from the scored rows.
