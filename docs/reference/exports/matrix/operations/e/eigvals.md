# eigvals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/eig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/eig.ts)

**Surfaces:** functions export

**Usage**

```ts
eigvals(matrix: DecompositionMatrixInput, options?: Omit<EigOptions, 'computeVectors' | 'left' | 'right' | 'vectorLayout'>): Array<{ re: number; im: number; }>
```

**See Also:** [`balanceForEig`](../a-b/balanceForEig.md) · [`eig`](eig.md) · [`powerIteration`](../p-2/powerIteration.md)
<!-- END GENERATED -->

Eigenvalues of a square matrix as complex pairs.

## Details

- `eigvals(A, options?)` returns the eigenvalues of the square `A` as `{ re, im }` pairs (computed through the QR iteration; no vectors).
- `options` accepts the eig options except the vector keys (`computeVectors`, `left`, `right`, `vectorLayout`) and the generalized `b` is valid.

## Options

- `options.b` — square SPD `B` for the generalized problem `A v = λ B v`.

## Examples

### Basic Examples

```ts
const ev = eigvals([
  [2, 1],
  [0, 2],
]);
ev[0].re; // => 2
ev[0].im; // => 0
```

## See Also

[`eigvalsBanded`](eigvalsBanded.md) and [`eigvalshTridiagonal`](eigvalshTridiagonal.md) read structured inputs, and [`eig`](eig.md) adds vectors.
