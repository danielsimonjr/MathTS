# matrixFromRows

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixFromRows<T>(...vectors: readonly (readonly T[])[]): T[][]
matrixFromRows(...vectors: (readonly unknown[] | BridgeMatrix)[]): unknown[][] | BridgeMatrix
```

**See Also:** [`count`](../a-c/count.md) · [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](matrixFromColumns.md) · [`matrixFromFunction`](matrixFromFunction.md) · [`ones`](ones.md)
<!-- END GENERATED -->

Build a matrix by passing in the rows as vectors.

## Details

- `matrixFromRows(v1, v2, ...)` stacks the vectors as the **rows** of the result, so `[1, 2]` and `[3, 4]` give `[[1, 2], [3, 4]]`; [`matrixFromColumns`](matrixFromColumns.md) is the column-wise twin.
- All vectors must share a length; the result is an `n × k` array or matrix with one row per vector, and a matrix argument returns a matrix.

## Examples

### Basic Examples

```ts
matrixFromRows([1, 2], [3, 4]); // => [[1,2],[3,4]]
```

## See Also

[`matrixFromColumns`](matrixFromColumns.md) stacks the rows as columns, and [`row`](row.md) extracts a row back out.
