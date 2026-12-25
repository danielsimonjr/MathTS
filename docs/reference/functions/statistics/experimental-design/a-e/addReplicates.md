# addReplicates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
addReplicates(design: readonly (readonly number[])[], numReplicates?: number, opts?: AddReplicatesOptions): number[][]
```

**See Also:** [`Residual`](../r-w/Residual.md) · [`addruns`](addruns.md) · [`coefci`](coefci.md) · [`doelabel`](doelabel.md) · [`effects`](effects.md) · [`effectsgraph`](effectsgraph.md) · [`randomize`](../r-w/randomize.md) · [`randomizeRunOrder`](../r-w/randomizeRunOrder.md)
<!-- END GENERATED -->

Append replicate copies of a design (MATLAB `addReplicates`).

## Details

- With the default `numReplicates = 1` the design doubles from N to 2N runs; `numReplicates: 0` copies it unchanged. `{ blockColumn, randomize, seed }` label or shuffle the copies.

## Examples

### Basic Examples

```ts
addReplicates([[1], [2]], 1).length; // => 4
```

## See Also

{addruns@experimental-design} appends new runs instead of copies.
