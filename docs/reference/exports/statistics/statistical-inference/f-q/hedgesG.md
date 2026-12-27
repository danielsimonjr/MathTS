# hedgesG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/effect-sizes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/effect-sizes.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hedgesG(a: Vec, b: Vec): number
```

**See Also:** [`cohensD`](../a-e/cohensD.md) · [`etaSquared`](../a-e/etaSquared.md) · [`glassDelta`](glassDelta.md) · [`rankBiserial`](../r-w/rankBiserial.md)
<!-- END GENERATED -->

Hedges' g: Cohen's d with the small-sample bias correction.

## Details

- `hedgesG(a, b)` multiplies [`cohensD`](../a-e/cohensD.md)'s pooled d by `1 - 3 / (4 * (n1 + n2) - 9)`, which shrinks the estimate a little for small samples and approaches it for large ones.
- The pooled-standard-deviation rules of `cohensD` carry over.

## Examples

### Basic Examples

```ts
hedgesG([1, 2, 3, 4], [3, 4, 5, 6]); // => -1.3471246421591014
hedgesG([1, 2, 3, 4], [3, 4, 5, 6]) / cohensD([1, 2, 3, 4], [3, 4, 5, 6]); // => 0.8695652173913044
```

## See Also

[`cohensD`](../a-e/cohensD.md) is the uncorrected form; [`glassDelta`](glassDelta.md) standardizes on the control alone.
