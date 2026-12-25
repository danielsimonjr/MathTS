# symCond

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symCond(A: SymMatrixInput, p: 1 | 2 | 'fro' | typeof Infinity = 2): string
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCtranspose`](symCtranspose.md)
<!-- END GENERATED -->

The condition number of a symbolic matrix.

## Details

- `symCond(A, p?)` returns the symbolic condition number expression for the norm `p` (`2` by default, also `1`, `Infinity`, `'fro'`).

## Examples

### Basic Examples

```ts
symCond([
  [2, 0],
  [0, 1],
]); // => 'max(2, 1)/min(2, 1)'
```

## See Also

[`symNorm`](../s-3/symNorm.md), [`symDet`](symDet.md), [`symInv`](symInv.md).
