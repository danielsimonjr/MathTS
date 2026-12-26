# detBatched

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/batched-linalg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/batched-linalg.ts)

**Surfaces:** functions export

**Usage**

```ts
detBatched(A: PageArrayInput): unknown
```

**See Also:** [`choleskyBatched`](../c-1/choleskyBatched.md) · [`crossBatched`](../c-2/crossBatched.md) · [`eigBatched`](../e/eigBatched.md) · [`invBatched`](../i-j/invBatched.md) · [`matmulBatched`](../m/matmulBatched.md) · [`solveBatched`](../s-1/solveBatched.md) · [`svdBatched`](../s-2/svdBatched.md)
<!-- END GENERATED -->

Determinant of every matrix page in a stack.

## Details

- `detBatched(A)` computes the determinant page by page for the last two axes of `A`, which must be square; every leading axis is a batch dimension.
- Returns a nested array of the batch shape (or a `Tensor` for a `Tensor` input).

## Options

- None.

## Examples

### Basic Examples

```ts
detBatched([
  [
    [2, 0],
    [0, 3],
  ],
  [
    [1, 2],
    [3, 4],
  ],
]); // => [6, -2]
```

## See Also

[`svdBatched`](../s-2/svdBatched.md) and [`eigBatched`](../e/eigBatched.md) batch other decompositions, and [`det`](../../../functions/factories/d-h/det.md) in the bridge category computes one determinant.
