# HadamardMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
HadamardMatrix(n: number, options: Pick<HadamardMatrixOptions, 'order'> = {}): number[][]
```

**See Also:** [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md) · [`invHilbertMatrix`](invHilbertMatrix.md)
<!-- END GENERATED -->

The orthogonal Hadamard matrix with rows in sequency (Walsh) order (Wolfram `HadamardMatrix`).

## Details

- Always normalized: entries are divided by `sqrt(n)`, so the matrix is symmetric and its own inverse.
- `n` must be a power of 2.
- `order` selects another row ordering: `'natural'`, `'dyadic'`, or `'sequency'`/`'walsh'` (default).

## Examples

### Basic Examples

```ts
HadamardMatrix(4)[1]; // => [0.5, 0.5, -0.5, -0.5]
```

## See Also

[`hadamardMatrix`](hadamardMatrix-2.md), [`hilbertMatrix`](hilbertMatrix.md), and [`pascalMatrix`](pascalMatrix.md).
