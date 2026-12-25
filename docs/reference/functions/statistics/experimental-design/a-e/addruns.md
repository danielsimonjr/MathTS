# addruns

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
addruns(design: readonly (readonly number[])[], runsToAdd: number | readonly (readonly number[])[], opts?: AddRunsOptions): number[][]
```

**See Also:** [`Residual`](../r-w/Residual.md) · [`addReplicates`](addReplicates.md) · [`coefci`](coefci.md) · [`doelabel`](doelabel.md) · [`effects`](effects.md) · [`effectsgraph`](effectsgraph.md) · [`randomize`](../r-w/randomize.md) · [`randomizeRunOrder`](../r-w/randomizeRunOrder.md)
<!-- END GENERATED -->

Append explicit run rows or center-point runs to a design (MATLAB `addruns`).

## Details

- `addruns(design, n)` appends n runs at the template values (the origin by default), and `addruns(design, matrix)` appends the given rows; `{ values }` sets the template.

## Examples

### Basic Examples

```ts
addruns([[1], [2]], 2); // => [[1], [2], [0], [0]]
```

## See Also

{addReplicates@experimental-design} copies existing runs.
