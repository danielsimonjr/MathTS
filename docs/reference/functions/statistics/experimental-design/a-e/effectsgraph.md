# effectsgraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
effectsgraph(design: readonly (readonly number[])[], response: readonly number[] | Float64Array, opts?: EffectsOptions): EffectsGraphResult
```

**See Also:** [`Residual`](../r-w/Residual.md) · [`addReplicates`](addReplicates.md) · [`addruns`](addruns.md) · [`coefci`](coefci.md) · [`doelabel`](doelabel.md) · [`effects`](effects.md) · [`randomize`](../r-w/randomize.md) · [`randomizeRunOrder`](../r-w/randomizeRunOrder.md)
<!-- END GENERATED -->

Plot coordinates of the main-effect, interaction, Pareto and half-normal plots.

## Details

- `effectsgraph(design, response, opts?)` reads the same effects as `effects` and returns the structured plot data `mainEffects`, `interactions`, `pareto`, `halfNormal`, `grandMean` and `thresholds`.

## Examples

### Basic Examples

```ts
const d = ff2n(2, { coded: true });
const g = effectsgraph(
  d,
  d.map((r) => r[0] - r[1] + 1)
);
Object.keys(g).join(' '); // => 'mainEffects interactions pareto halfNormal grandMean thresholds'
```

## See Also

{effects@experimental-design} gives the numeric summary.
