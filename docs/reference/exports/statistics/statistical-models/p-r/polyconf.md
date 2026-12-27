# polyconf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-inference.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-inference.ts)

**Surfaces:** functions export

**Usage**

```ts
polyconf(pInput: ScientificVector, xInput: number | ScientificVector, S?: PolyConfStructure, options?: PolyConfOptions): PolyConfResult
```

**See Also:** [`coefCI`](../a-c/coefCI.md) · [`coefTest`](../a-c/coefTest.md) · [`designMatrix`](../d-e/designMatrix-2.md) · [`devianceTest`](../d-e/devianceTest.md) · [`glmval`](../g-k/glmval.md) · [`invpred`](../g-k/invpred.md) · [`regress`](regress.md) · [`regstats`](regstats.md)
<!-- END GENERATED -->

Evaluates a polynomial fit with prediction or confidence intervals.

## Details

- `polyconf(p, x, S?, options?)` evaluates the polynomial `p` at `x` (a scalar or vector) and, when the error structure `S` is supplied — the `{ R, df, normr }` output of MATLAB's `polyfit`, or `{ cov, df }` — adds the interval `delta` and its `lower`, `upper` bounds.
- `options` selects `alpha` (default `0.05`), `predopt` (`'observation'` prediction interval default, or `'functional'` curve CI), `simopt` (Working-Hotelling simultaneous band, default `'off'`) and `ascending` (coefficient order, default MATLAB's descending).

## Examples

### Basic Examples

```ts
const r = polyconf([1, 2], 3);
[r.y[0], r.upper[0]]; // => [5, 5]
```

## See Also

[`polyfit`](../../../functions/typed/p-2/polyfit-2.md) (functions-root records) produce the `S` structure.
