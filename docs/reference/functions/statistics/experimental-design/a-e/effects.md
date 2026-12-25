# effects

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
effects(design: readonly (readonly number[])[], response: readonly number[] | Float64Array, opts?: EffectsOptions): EffectsResult
```

**See Also:** [`Residual`](../r-w/Residual.md) · [`addReplicates`](addReplicates.md) · [`addruns`](addruns.md) · [`coefci`](coefci.md) · [`doelabel`](doelabel.md) · [`effectsgraph`](effectsgraph.md) · [`randomize`](../r-w/randomize.md) · [`randomizeRunOrder`](../r-w/randomizeRunOrder.md)
<!-- END GENERATED -->

Main and interaction effects, sums of squares and Lenth thresholds of a 2-level factorial.

## Details

- `effects(design, response, opts?)` normalizes 0/1 columns to -1/+1, computes the effects up to `maxOrder` (default 2), and returns `names`, `effects`, `halfEffects`, `sumOfSquares`, `percentContribution`, `grandMean` and the Lenth thresholds `pse`, `me`, `sme`.

## Examples

### Basic Examples

```ts
const d = ff2n(2, { coded: true });
const e = effects(
  d,
  d.map((r) => 3 * r[0] - 2 * r[1] + 1)
);
e.names; // => ['A', 'B', 'A:B']
e.effects; // => [6, -4, 0]
```

## See Also

{effectsgraph@experimental-design} gives the plot coordinates of the same analysis.
