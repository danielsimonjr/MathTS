# randomize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
randomize(design: readonly (readonly number[])[], opts?: RandomizeDesignOptions): number[][]
```

**See Also:** [`Residual`](Residual.md) · [`addReplicates`](../a-e/addReplicates.md) · [`addruns`](../a-e/addruns.md) · [`coefci`](../a-e/coefci.md) · [`doelabel`](../a-e/doelabel.md) · [`effects`](../a-e/effects.md) · [`effectsgraph`](../a-e/effectsgraph.md) · [`randomizeRunOrder`](randomizeRunOrder.md)
<!-- END GENERATED -->

Row-permute a design, optionally within blocks (the Mathcad form).

## Details

- `randomize(design, opts?)` is `randomizeRunOrder(...).design`; `seed` fixes the shuffle and `blocks` shuffles inside each block group only.

## Examples

### Basic Examples

```ts
randomize(
  [
    [1, 0],
    [0, 1],
  ],
  { seed: 1 }
); // => [[1, 0], [0, 1]]
```

## See Also

[`randomizeRunOrder`](randomizeRunOrder.md) returns the index maps too.
