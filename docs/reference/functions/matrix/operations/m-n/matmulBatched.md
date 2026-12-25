# matmulBatched

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/batched-linalg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/batched-linalg.ts)

**Surfaces:** functions export

**Usage**

```ts
matmulBatched<T extends TensorBoxLike>(a: T, b: PageArrayInput): T
matmulBatched(a: PageArrayInput, b: PageArrayInput): unknown
```

**See Also:** [`choleskyBatched`](../c-1/choleskyBatched.md) · [`crossBatched`](../c-2/crossBatched.md) · [`detBatched`](../d/detBatched.md) · [`eigBatched`](../e-f/eigBatched.md) · [`invBatched`](../g-i/invBatched.md) · [`solveBatched`](../s-1/solveBatched.md) · [`svdBatched`](../s-2/svdBatched.md)
<!-- END GENERATED -->

Batched matrix product over the last two axes of stacked arrays.

## Details

- `matmulBatched(a, b)` multiplies the last two axes of `a` and `b` page by page, broadcasting the leading batch axes like NumPy; a 1-D operand reads as a row vector (`a`) or column vector (`b`) that drops from the output again.
- Inner dimensions must agree; the output kind follows a `Tensor` input.

## Options

- None.

## Examples

### Basic Examples

```ts
matmulBatched(
  [
    [
      [1, 0],
      [0, 2],
    ],
    [
      [3, 0],
      [0, 4],
    ],
  ],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[[1, 0], [0, 2]], [[3, 0], [0, 4]]]
```

## See Also

[`solveBatched`](../s-1/solveBatched.md) and [`invBatched`](../g-i/invBatched.md) batch the other linear algebra, and [`matvec`](matvec.md) applies one vector.
