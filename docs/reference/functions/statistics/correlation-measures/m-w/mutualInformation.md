# mutualInformation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/distances.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/distances.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mutualInformation(xLabels: Vec | VectorMatrix, yLabels: Vec | VectorMatrix): number
```

**See Also:** [`ecdf`](../a-l/ecdf.md) · [`energyDistance`](../a-l/energyDistance.md) · [`wassersteinDistance`](wassersteinDistance.md)
<!-- END GENERATED -->

Mutual information of two discrete label sequences, in nats.

## Details

- `mutualInformation(x, y)` estimates `I(X; Y) = Σ pxy * log(pxy / (px * py))` from label frequencies, so it needs no model.
- The sequences must have one common length; empty input throws a `RangeError`.
- Independent labels give `0`; perfectly aligned labels give `log(n)` when every label pair is distinct.
- A `VectorMatrix` input takes its vector form.

## Examples

### Basic Examples

```ts
mutualInformation([0, 1, 0, 1], [0, 1, 0, 1]); // => 0.6931471805599453
mutualInformation([0, 1, 0, 1], [0, 0, 1, 1]); // => 0
```

## See Also

[`kldivergence`](../../api-bindings/b-s/kldivergence.md) scores one distribution against the other; [`chi2Contingency`](../../statistical-inference/a-e/chi2Contingency.md) tests the association of a contingency table.
