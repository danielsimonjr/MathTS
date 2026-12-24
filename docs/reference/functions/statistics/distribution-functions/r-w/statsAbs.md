# statsAbs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/fit-generic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/fit-generic.ts)

**Surfaces:** functions export

**Usage**

```ts
statsAbs(dist: Distribution): Distribution
```

**See Also:** [`AlternativeHypothesis`](../a-b/AlternativeHypothesis.md) · [`BarlowProschanImportance`](../a-b/BarlowProschanImportance.md) · [`ConfidenceLevel`](../c-e/ConfidenceLevel.md) · [`ConfidenceTransform`](../c-e/ConfidenceTransform.md) · [`fit`](../f-k/fit.md) · [`rvAbs`](rvAbs.md)
<!-- END GENERATED -->

The distribution of `Y = |X|` for a base distribution (primary name).

## Details

- Folds the negative half of the base law onto the positive half, doubling the density there.

## Examples

### Basic Examples

```ts
statsAbs(normalDist(0, 1)).pdf(0); // => 0.7978845608028654
```

## See Also

[`rvAbs`](rvAbs.md) is the alias.
