# ConfidenceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/fit-generic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/fit-generic.ts)

**Surfaces:** functions export

**Usage**

```ts
ConfidenceTransform(spec?: ConfidenceTransformName | CustomConfidenceTransform): ConfidenceTransformSpec
```

**See Also:** [`AlternativeHypothesis`](../a-b/AlternativeHypothesis.md) · [`BarlowProschanImportance`](../a-b/BarlowProschanImportance.md) · [`ConfidenceLevel`](ConfidenceLevel.md) · [`fit`](../f-k/fit.md) · [`rvAbs`](../r-w/rvAbs.md) · [`statsAbs`](../r-w/statsAbs.md)
<!-- END GENERATED -->

A named forward/inverse transform pair for a confidence scale (Wolfram `ConfidenceTransform` parity).

## Details

- The spec is a name such as `'identity'`, `'log'`, or a custom `{ forward, inverse }` pair; the default is `'identity'`.

## Examples

### Basic Examples

```ts
ConfidenceTransform('log').name; // => 'log'
```

## See Also

[`ConfidenceLevel`](ConfidenceLevel.md).
