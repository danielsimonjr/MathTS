# diag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
diag(Array)
diag(Array, number)
diag(Array, BigNumber)
diag(Array, string)
diag(Array, number, string)
diag(Array, BigNumber, string)
diag(Matrix)
diag(Matrix, number)
diag(Matrix, BigNumber)
diag(Matrix, string)
diag(Matrix, number, string)
diag(Matrix, BigNumber, string)
```

**See Also:** [`count`](../a-c/count.md) · [`det`](det.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](../m-r/matrixFromColumns.md) · [`matrixFromFunction`](../m-r/matrixFromFunction.md) · [`matrixFromRows`](../m-r/matrixFromRows.md) · [`ones`](../m-r/ones.md)
<!-- END GENERATED -->

Diagonal extraction and construction.

## Details

- A vector in builds the square matrix with that diagonal; a matrix in reads its diagonal out as a vector of the same storage.
- A trailing `k` shifts the diagonal: `k = 1` writes the superdiagonal, `k = -1` the subdiagonal, and the result matrix grows to fit.
- The storage of the input carries over: an array gives an array, a `matrix()` result gives a matrix.

## Examples

### Basic Examples

```ts
diag([1, 2, 3]); // => [[1,0,0],[0,2,0],[0,0,3]]
diag([
  [1, 2],
  [3, 4],
]); // => [1,4]
diag([1, 2], 1); // => [[0,1,0],[0,0,2]]
```

## See Also

[`det`](det.md) multiplies the diagonal of a triangular matrix, and [`identity`](../i-l/identity.md) is `diag(ones(1))`.
