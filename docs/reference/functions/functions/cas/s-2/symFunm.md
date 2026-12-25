# symFunm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symFunm(A: SymMatrixInput, fnName: string): string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

A scalar function applied to a symbolic matrix.

## Details

- `symFunm(A, fnName)` computes the matrix function `f(A)` for the scalar function name (`'exp'`, `'log'`, `'sin'`, `'cos'`, `'sqrt'`, ...), through the spectral form of the matrix.

## Examples

### Basic Examples

```ts
symFunm(
  [
    [0, 1],
    [0, 0],
  ],
  'exp'
); // => [['1', '1'], ['0', '1']]
```

## See Also

[`symExpm`](symExpm.md), [`symLogm`](symLogm.md), [`symSqrtm`](../s-3/symSqrtm.md).
