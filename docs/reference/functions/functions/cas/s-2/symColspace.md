# symColspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symColspace(A: SymMatrixInput): string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symCond`](symCond.md) · [`symCtranspose`](symCtranspose.md)
<!-- END GENERATED -->

A basis of the column space of a symbolic matrix.

## Details

- `symColspace(A)` returns an `m x r` matrix whose columns form a basis of the column space, exactly (the numeric `colspace` runs the same on numbers).

## Examples

### Basic Examples

```ts
symColspace([
  [1, 2],
  [2, 4],
]); // => [['1'], ['2']]
```

## See Also

[`symRank`](../s-3/symRank.md), [`symRref`](../s-3/symRref.md), [`colspace`](../c-1/colspace.md).
