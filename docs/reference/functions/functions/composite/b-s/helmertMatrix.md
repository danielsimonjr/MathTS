# helmertMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
helmertMatrix(n: number, full = false): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md) · [`invHilbertMatrix`](invHilbertMatrix.md)
<!-- END GENERATED -->

Helmert matrix of orthonormal contrast rows.

## Details

- Returns the `(n−1) × n` contrast matrix by default.
- With `full` true, returns the `n × n` orthogonal matrix whose first row is `1/sqrt(n)`.

## Examples

### Basic Examples

```ts
helmertMatrix(3); // => [[0.7071067811865475, -0.7071067811865475, 0], [0.4082482904638631, 0.4082482904638631, -0.8164965809277261]]
```

## See Also

[`hadamardMatrix`](hadamardMatrix-2.md), [`dftMatrix`](dftMatrix.md), and [`leslieMatrix`](leslieMatrix.md).
