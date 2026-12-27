# rvHistogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/derived/rv-histogram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/derived/rv-histogram.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rvHistogram(hist: HistogramInput, opts?: RvHistogramOptions): Distribution
```

<!-- END GENERATED -->

Continuous piecewise-constant histogram distribution from bin counts and edges.

## Details

- `hist` is `[counts, edges]` or `{ counts, edges }`, with `counts.length + 1` strictly increasing edges.
- By default counts are bin masses; with `density: true` they are bin heights.

## Examples

### Basic Examples

```ts
rvHistogram([
  [1, 1],
  [0, 1, 2],
]).mean; // => 1
rvHistogram([
  [1, 1],
  [0, 1, 2],
]).cdf(1); // => 0.5
```

## See Also

[`histogramDist`](../h-j/histogramDist.md), [`rvContinuous`](../r/rvContinuous.md), [`rvDiscrete`](../r/rvDiscrete.md), and [`empiricalDist`](../e-f/empiricalDist.md).
