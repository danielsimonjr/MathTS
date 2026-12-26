# eigBatched

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/batched-linalg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/batched-linalg.ts)

**Surfaces:** functions export

**Usage**

```ts
eigBatched(A: PageArrayInput, options?: PageEigOptions): PageEigResult
```

**See Also:** [`choleskyBatched`](../c-1/choleskyBatched.md) · [`crossBatched`](../c-2/crossBatched.md) · [`detBatched`](../d/detBatched.md) · [`invBatched`](../i-j/invBatched.md) · [`matmulBatched`](../m/matmulBatched.md) · [`solveBatched`](../s-1/solveBatched.md) · [`svdBatched`](../s-2/svdBatched.md)
<!-- END GENERATED -->

Eigenvalues of every matrix page in a stack.

## Details

- `eigBatched(A, options?)` computes eigenvalues page by page along the last two square axes of `A`; every leading axis is a batch dimension.
- The result carries the eigenvalues of each page; `options` selects real/complex handling like the single-page `eig`.

## Options

- `options` — the page-wise eig options (see the `eigBatched` source for the accepted keys).

## Examples

### Basic Examples

```ts
eigBatched([
  [
    [2, 1],
    [1, 2],
  ],
]).values; // => [[{ re: 3, im: 0 }, { re: 1, im: 0 }]]
```

## See Also

[`svdBatched`](../s-2/svdBatched.md), [`choleskyBatched`](../c-1/choleskyBatched.md), and [`detBatched`](../d/detBatched.md) batch other decompositions, and [`eig`](eig.md) is the single-page entry.
