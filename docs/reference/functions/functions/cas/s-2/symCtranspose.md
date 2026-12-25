# symCtranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symCtranspose(A: SymMatrixInput): string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

The conjugate transpose of a symbolic matrix.

## Details

- `symCtranspose(A)` returns the conjugate transpose entries: each entry conjugated and the matrix transposed.

## Examples

### Basic Examples

```ts
symCtranspose([
  ['a', 'b'],
  ['c', 'd'],
]); // => [['conj(a)', 'conj(c)'], ['conj(b)', 'conj(d)']]
```

## See Also

[`symTranspose`](../s-3/symTranspose.md), [`adjoint`](../a-1/adjoint.md), [`symInv`](symInv.md).
