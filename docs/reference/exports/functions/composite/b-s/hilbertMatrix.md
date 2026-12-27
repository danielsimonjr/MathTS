# hilbertMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
hilbertMatrix(n: number): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`invHilbertMatrix`](invHilbertMatrix.md)
<!-- END GENERATED -->

Hilbert matrix with entries `H_ij = 1 / (i + j + 1)`.

## Details

- Returns the `n × n` matrix; indices are 0-based, so `H[0][0] = 1`.
- The matrix is symmetric and famously ill-conditioned as `n` grows.

## Examples

### Basic Examples

```ts
hilbertMatrix(3); // => [[1, 0.5, 0.3333333333333333], [0.5, 0.3333333333333333, 0.25], [0.3333333333333333, 0.25, 0.2]]
```

## See Also

[`invHilbertMatrix`](invHilbertMatrix.md), [`pascalMatrix`](pascalMatrix.md), and [`hankelMatrix`](hankelMatrix.md).
