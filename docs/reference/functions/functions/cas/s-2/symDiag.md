# symDiag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symDiag(v: readonly SymEntryInput[] | SymMatrixInput, k = 0): string[] | string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

A diagonal matrix, or the diagonal of one.

## Details

- `symDiag(v, k?)` builds a diagonal matrix from a 1D list of entries; given a matrix it extracts its diagonal, with `k` the offset (0 main diagonal, positive superdiagonal, negative subdiagonal).

## Examples

### Basic Examples

```ts
symDiag(['a', 'b']); // => [['a', '0'], ['0', 'b']]
symDiag([
  [1, 2],
  [3, 4],
]); // => ['1', '4']
symDiag(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => ['2']
```

## See Also

[`symTril`](../s-3/symTril.md), [`symTriu`](../s-3/symTriu.md), [`symVertcat`](../s-3/symVertcat.md).
