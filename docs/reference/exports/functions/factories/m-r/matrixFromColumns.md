# matrixFromColumns

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixFromColumns<T>(...vectors: readonly (readonly T[])[]): T[][]
matrixFromColumns(...vectors: (readonly unknown[] | BridgeMatrix)[]): unknown[][] | BridgeMatrix
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromFunction`](matrixFromFunction.md) · [`matrixFromRows`](matrixFromRows.md) · [`ones`](ones.md)
<!-- END GENERATED -->

Build a matrix by passing in the columns as vectors.

## Details

- `matrixFromColumns(v1, v2, ...)` stacks the vectors as the **columns** of the result, so `[1, 2]` and `[3, 4]` give `[[1, 3], [2, 4]]`; [`matrixFromRows`](matrixFromRows.md) is the row-wise twin.
- All vectors must share a length; the result is an `n × k` array or matrix with one column per vector.
- A matrix in any argument position returns a matrix; plain arrays return an array.

## Examples

### Basic Examples

```ts
matrixFromColumns([1, 2], [3, 4]); // => [[1,3],[2,4]]
```

## See Also

[`matrixFromRows`](matrixFromRows.md) fills the rows instead, and [`column`](../a-c/column.md) extracts a column back out.
