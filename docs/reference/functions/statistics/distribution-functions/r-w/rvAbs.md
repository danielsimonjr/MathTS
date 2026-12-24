# rvAbs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/fit-generic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/fit-generic.ts)

**Surfaces:** functions export

**Usage**

```ts
rvAbs(dist: Distribution): Distribution
```

**See Also:** [`AlternativeHypothesis`](../a-b/AlternativeHypothesis.md) · [`BarlowProschanImportance`](../a-b/BarlowProschanImportance.md) · [`ConfidenceLevel`](../c-e/ConfidenceLevel.md) · [`ConfidenceTransform`](../c-e/ConfidenceTransform.md) · [`fit`](../f-k/fit.md) · [`statsAbs`](statsAbs.md)
<!-- END GENERATED -->

The distribution of `Y = |X|` for a base distribution (`rv_abs` parity).

## Details

- Companion of [`statsExp`](statsExp.md) and [`statsLog`](statsLog.md) in the transform family.

## Examples

### Basic Examples

```ts
rvAbs(normalDist(0, 1)).cdf(1); // => 0.6826894921370856
```

## See Also

[`statsExp`](statsExp.md).
