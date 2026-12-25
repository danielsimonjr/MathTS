# symLogm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symLogm(A: SymMatrixInput): string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

The matrix logarithm of a symbolic matrix.

## Details

- `symLogm(A)` computes the symbolic `log(A)` through the spectral form; the numeric `logm` runs the same on numbers.

## Examples

### Basic Examples

```ts
symLogm([
  [4, 0],
  [0, 16],
]); // => [['log(4)', '0'], ['0', 'log(16)']]
```

## See Also

[`symExpm`](symExpm.md), [`symFunm`](symFunm.md), [`logm`](../j-l/logm.md).
