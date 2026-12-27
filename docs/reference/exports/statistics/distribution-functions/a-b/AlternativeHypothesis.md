# AlternativeHypothesis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/fit-generic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/fit-generic.ts)

**Surfaces:** functions export

**Usage**

```ts
AlternativeHypothesis(spec?: AlternativeHypothesisInput): AlternativeHypothesisSpec
```

**See Also:** [`BarlowProschanImportance`](BarlowProschanImportance.md) · [`ConfidenceLevel`](../c-e/ConfidenceLevel.md) · [`ConfidenceTransform`](../c-e/ConfidenceTransform.md) · [`fit`](../f-k/fit.md) · [`rvAbs`](../r-w/rvAbs.md) · [`statsAbs`](../r-w/statsAbs.md)
<!-- END GENERATED -->

Normalize an alternative-hypothesis spec into a structured descriptor (Wolfram `AlternativeHypothesis` parity).

## Details

- Accepts `'TwoSided' | 'Greater' | 'Less' | 'Unequal'`, their snake_case forms, `'both' | 'right' | 'left'`, and the symbols `'!=' | '>' | '<'`; the default is `'TwoSided'`.
- Returns `{ wolfram, scipy, tail, pValueFromTwoSided }`.

## Examples

### Basic Examples

```ts
AlternativeHypothesis('greater').wolfram; // => 'Greater'
AlternativeHypothesis('!=').scipy; // => 'two-sided'
```

## See Also

The confidence descriptors: [`ConfidenceLevel`](../c-e/ConfidenceLevel.md).
