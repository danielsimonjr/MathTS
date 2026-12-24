# survivalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/composed-families/survival-law.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/composed-families/survival-law.ts)

**Surfaces:** functions export

**Usage**

```ts
survivalDist(times: ArrayLike<number>, options?: SurvivalDistOptions): SurvivalDistribution
```

<!-- END GENERATED -->

Lifetime distribution estimated from right-censored data by the Kaplan–Meier method.

## Details

- `times` are non-negative event and censoring times; `options.censoring` (or `event`) marks each time.
- It is a discrete law with a mass at every event time; `residual` is the mass after the last event.

## Examples

### Basic Examples

```ts
survivalDist([1, 2, 3, 4], { censoring: [0, 1, 0, 0] }).sf(3); // => 0.375
```

## See Also

[`empiricalDist`](../e-f/empiricalDist.md), [`standbyDist`](../s/standbyDist.md), [`truncatedDist`](../t-v/truncatedDist.md), and [`censoredDist`](../c-d/censoredDist.md).
