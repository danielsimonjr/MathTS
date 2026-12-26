# selectFrontModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/pareto-front.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/pareto-front.ts)

**Surfaces:** functions export

**Usage**

```ts
selectFrontModel<T>(scored: readonly ScoredCandidate<T>[], mode?: 'accuracy' | 'score' | 'best', options?: { bestLossFactor?: number }): ScoredCandidate<T>
```

**See Also:** [`paretoFront`](paretoFront.md) · [`scoreFront`](scoreFront.md)
<!-- END GENERATED -->

Picks one model off a scored Pareto front.

## Details

- `mode` defaults to `'best'` with factor `1.5`: it keeps rows with `loss <= 1.5 * min(loss)` and takes the maximum score from those.
- `'accuracy'` returns the minimum-loss row; `'score'` the maximum-score row. If every score is `null`, `'score'` and `'best'` both fall back to `'accuracy'`; a mix of `null` and numeric scores throws.
- Ties break on lower complexity, then on the earlier input index; `NaN` is worse than every other score, including `-Infinity`.
- The return value is the same object as the chosen row; an empty front throws `ParetoFrontError: selectFrontModel: empty front`.

## Examples

### Basic Examples

```ts
const front = paretoFront([
  { loss: 0.5, complexity: 1, item: 'A' },
  { loss: 0.1, complexity: 3, item: 'B' },
]);
const scored = scoreFront(front);
selectFrontModel(scored, 'best').item; // => 'B'
selectFrontModel(scored, 'accuracy').item; // => 'B'
selectFrontModel(scored, 'score').item; // => 'B'
```

### Possible Issues

```ts
let rejected = false;
try {
  selectFrontModel([]);
} catch (e) {
  rejected = e instanceof ParetoFrontError;
}
rejected; // => true
```

## See Also

[`scoreFront`](scoreFront.md) supplies the scores, and [`paretoFront`](paretoFront.md).
