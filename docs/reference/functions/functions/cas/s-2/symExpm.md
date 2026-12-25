# symExpm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symExpm(A: SymMatrixInput): string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

The matrix exponential of a symbolic matrix.

## Details

- `symExpm(A)` computes the symbolic `exp(A)` through the Jordan form (or the eigendecomposition); the entries are exact texts.

## Examples

### Basic Examples

```ts
symExpm([
  [0, 1],
  [0, 0],
]); // => [['1', '1'], ['0', '1']]
symExpm([
  [1, 0],
  [0, 2],
]); // => [['exp(1)', '0'], ['0', 'exp(2)']]
```

## See Also

[`symFunm`](symFunm.md), [`symLogm`](symLogm.md), [`symSqrtm`](../s-3/symSqrtm.md).
