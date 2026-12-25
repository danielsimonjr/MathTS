# tensorEig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/eig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/eig.ts)

**Surfaces:** package root

**Usage**

```ts
tensorEig(t: Tensor, rowAxes: ReadonlyArray<number>, opts?: TensorEigOpts): TensorEigResult
```

**See Also:** [`tensorEigWasm`](tensorEigWasm.md)
<!-- END GENERATED -->

Compute the eigendecomposition of a reshaped tensor.

## Details

- `tensor.tensorEig(t, rowAxes, opts?)` permutes the axes of `t` into a row group (`rowAxes`) and a column group (the rest), reshapes it to the square matrix it encodes, and returns `{ eigenvalues, eigenvectors?, eigenvaluesImaginary? }`.
- `eigenvalues` is a length-`n` tensor of the real parts. `eigenvectors` (default computed) holds one eigenvector per column of the `n × n` tensor, and when the general path finds any eigenvalue with a non-zero imaginary part, `eigenvaluesImaginary` carries those parts.
- `opts.symmetric: true` symmetrizes the reshaped matrix first and routes the stable real-eigenvalue path, so `eigenvaluesImaginary` stays undefined; `opts.computeVectors: false` returns only the eigenvalues and skips the vector work.
- The reshaped matrix must be square.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [2, 0],
  [0, 5],
]);
const r = tensor.tensorEig(t, [0]);
Array.from(r.eigenvalues.data); // => [2, 5]
Array.from(r.eigenvectors.data); // => [1, 0, 0, 1]
const sym = tensor.tensorEig(t, [0], { symmetric: true });
sym.eigenvaluesImaginary === undefined; // => true
const vals = tensor.tensorEig(t, [0], { computeVectors: false });
vals.eigenvectors === undefined; // => true
```

## See Also

[`tensorSvd`](tensorSvd.md) factors a rectangular reshape, and [`tensorQr`](tensorQr.md) orthonormalizes the row group.
