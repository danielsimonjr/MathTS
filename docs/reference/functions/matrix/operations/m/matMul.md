# matMul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/common.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/common.ts)

**Surfaces:** package root

**Usage**

```ts
matMul(A: number[][], B: number[][]): number[][]
```

<!-- END GENERATED -->

Dense nested-array matrix product `C = A × B`.

## Details

- Operates on plain `number[][]` (row-major), with an i-k-j accumulation loop that skips multiplications when `A[i][k]` is zero.
- Shapes are `(m × p) · (p × n) → (m × n)`; `A` must be non-empty and `B` must have a row so the inner dimensions read.
- The product runs through the shared `gemmF64` kernel, so the numeric path is the same one the WASM-backed multiply uses.

## Examples

### Basic Examples

```ts
matMul(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ]
); // => [[19, 22], [43, 50]]
matMul(
  [
    [0, 1],
    [1, 0],
  ],
  [
    [1, 2],
    [3, 4],
  ]
); // => [[3, 4], [1, 2]]
```

## See Also

[`mpower`](mpower.md), [`lq`](../l/lq.md), [`ql`](../q-r/ql.md).
