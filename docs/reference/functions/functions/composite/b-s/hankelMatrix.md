# hankelMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
hankelMatrix(c: Vec, r?: Vec): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md) · [`invHilbertMatrix`](invHilbertMatrix.md)
<!-- END GENERATED -->

Hankel matrix from a first column `c` and an optional last row `r`.

## Details

- Entry `H_ij = c[i+j]` while `i+j < c.length`, else `r[i+j−c.length+1]`.
- `r[0]` is ignored (the corner is `c[last]`); the default `r` is all zeros.

## Examples

### Basic Examples

```ts
hankelMatrix([1, 2, 3]); // => [[1, 2, 3], [2, 3, 0], [3, 0, 0]]
```

### Scope

A rectangular Hankel matrix keeps the last entry of the column at the shared corner.

```ts
hankelMatrix([1, 2], [99, 3, 4]); // => [[1, 2, 3], [2, 3, 4]]
```

## See Also

[`hilbertMatrix`](hilbertMatrix.md), [`fiedlerMatrix`](fiedlerMatrix.md), and [`toeplitz`](../../../matrix/operations/t-u/toeplitz.md).
