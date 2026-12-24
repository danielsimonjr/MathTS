# rvDiscrete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/derived/rv-discrete.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/derived/rv-discrete.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rvDiscrete(spec: RvDiscreteSpec): Distribution
```

<!-- END GENERATED -->

Custom discrete distribution from `(values, probs)` or a `pmf`.

## Details

- `spec` gives finite `(values, probs)` pairs summing to 1, or a `pmf`/`logpmf` over an integer `support`.
- `loc` shifts the law.

## Examples

### Basic Examples

```ts
rvDiscrete({ values: [0, 1], probs: [0.5, 0.5] }).mean; // => 0.5
rvDiscrete({ values: [0, 1], probs: [0.5, 0.5] }).pmf(1); // => 0.5
```

## See Also

[`rvContinuous`](../r/rvContinuous.md), [`rvHistogram`](../r/rvHistogram.md), [`probabilityDist`](../p-q/probabilityDist.md), and [`categoricalDist`](../c-d/categoricalDist.md).
