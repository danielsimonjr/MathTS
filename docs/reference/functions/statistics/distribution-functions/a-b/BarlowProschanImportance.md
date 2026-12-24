# BarlowProschanImportance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/fit-generic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/fit-generic.ts)

**Surfaces:** functions export

**Usage**

```ts
BarlowProschanImportance(system: ReliabilitySystemSpec, components: readonly Distribution[] | readonly number[]): number[]
```

**See Also:** [`AlternativeHypothesis`](AlternativeHypothesis.md) · [`ConfidenceLevel`](../c-e/ConfidenceLevel.md) · [`ConfidenceTransform`](../c-e/ConfidenceTransform.md) · [`fit`](../f-k/fit.md) · [`rvAbs`](../r-w/rvAbs.md) · [`statsAbs`](../r-w/statsAbs.md)
<!-- END GENERATED -->

Barlow-Proschan importance of every component, averaged over time (Wolfram `BarlowProschanImportance` parity).

## Details

- Weights each component's chance of being the system-killing failure, time-averaged over the components' lifetime distributions.
- The system is a `'series'`/`'parallel'`/k-out-of-n style spec; components pass lifetime distributions.

## Examples

### Basic Examples

```ts
BarlowProschanImportance('series', [exponentialDist(1), exponentialDist(2)]); // => [0.3333333333333333, 0.6666666666666666]
```

## See Also

[`FussellVeselyImportance`](../f-k/FussellVeselyImportance.md).
