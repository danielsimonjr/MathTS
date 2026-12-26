# symChol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symChol(A: SymMatrixInput, triangle: 'upper' | 'lower' = 'upper'): string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md) · [`symCtranspose`](symCtranspose.md)
<!-- END GENERATED -->

The Cholesky factor of a symbolic matrix.

## Details

- `symChol(A, triangle?)` factors a square symmetric symbolic matrix `A = R'R` exactly; `triangle` is `'upper'` (default) or `'lower'`, and the numeric matrices go through `chol`.

## Examples

### Basic Examples

```ts
symChol([
  [4, 2],
  [2, 3],
]); // => [['2', '1'], ['0', 'sqrt(2)']]
```

## See Also

[`chol`](../../../matrix/operations/c-1/chol.md), [`symQr`](../s-3/symQr.md), [`symLu`](symLu.md).
