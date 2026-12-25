# matmulToeplitz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/circulant-toeplitz.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/circulant-toeplitz.ts)

**Surfaces:** functions export

**Usage**

```ts
matmulToeplitz(c: readonly number[] | readonly [readonly number[], readonly number[]], x: readonly number[]): number[]
matmulToeplitz(c: readonly number[] | readonly [readonly number[], readonly number[]], x: readonly (readonly number[])[]): number[][]
matmulToeplitz(c: readonly ScalarEntry[] | readonly [readonly ScalarEntry[], readonly ScalarEntry[]], x: NestedScalars): NestedRealOrComplex
```

**See Also:** [`solveCirculant`](../s-1/solveCirculant.md) · [`solvehBanded`](../s-1/solvehBanded.md)
<!-- END GENERATED -->

Multiply a Toeplitz matrix by a vector or matrix without building it.

## Details

- `matmulToeplitz(c, x) applies` the `m × n` Toeplitz matrix (first column `c`, first row `c` mirrored) to `x` in O(n log n) via a circulant embedding and FFT when large, and directly when small.
- The two-vector form `matmulToeplitz([c, r], x)` gives column and row separately (`r[0]` is ignored, the corner follows `c[0]`).
- `x` may be a vector or a matrix of stacked right-hand sides (rows).

## Options

- None.

## Examples

### Basic Examples

```ts
matmulToeplitz([1, 2], [3, 4]); // => [11, 10]
```

## See Also

[`solveCirculant`](../s-1/solveCirculant.md) solves the circulant variant, and [`toeplitz`](../t-u/toeplitz.md) builds the matrix.
