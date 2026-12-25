# randomizeRunOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
randomizeRunOrder(design: readonly (readonly number[])[], opts?: RandomizeDesignOptions): RandomizeRunOrderResult
```

**See Also:** [`Residual`](Residual.md) · [`addReplicates`](../a-e/addReplicates.md) · [`addruns`](../a-e/addruns.md) · [`coefci`](../a-e/coefci.md) · [`doelabel`](../a-e/doelabel.md) · [`effects`](../a-e/effects.md) · [`effectsgraph`](../a-e/effectsgraph.md) · [`randomize`](randomize.md)
<!-- END GENERATED -->

Shuffle the run order of a design and return the standard-order mappings.

## Details

- `randomizeRunOrder(design, opts?)` returns `{ design, runOrder, standardOrder, blocks? }`: the shuffled matrix and the two index maps, with block-respecting shuffling when `blocks` is given.

## Examples

### Basic Examples

```ts
const r = randomizeRunOrder(
  [
    [1, 0],
    [0, 1],
  ],
  { seed: 1 }
);
r.design; // => [[1, 0], [0, 1]]
r.runOrder; // => [1, 2]
```

## See Also

{randomize@experimental-design} is the matrix-only form.
