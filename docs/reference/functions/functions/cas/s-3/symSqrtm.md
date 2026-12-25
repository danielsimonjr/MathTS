# symSqrtm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-factorizations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-factorizations.ts)

**Surfaces:** functions export

**Usage**

```ts
symSqrtm(A: SymMatrixInput): string[][]
```

**See Also:** [`symNorm`](symNorm.md) · [`symOrth`](symOrth.md) · [`symPinv`](symPinv.md) · [`symQr`](symQr.md) · [`symRref`](symRref.md) · [`symSvd`](symSvd.md)
<!-- END GENERATED -->

The principal square root of a symbolic matrix.

## Details

- `symSqrtm(A)` computes the principal square root as the interpolating polynomial of `sqrt` at the eigenvalues (with derivatives at multiple roots), so the matrix needs no basis of eigenvectors.
- Throws a RangeError when a multiple eigenvalue 0 leaves no square root, or an eigenvalue has degree above 2 over the entries.

## Examples

### Basic Examples

```ts
symSqrtm([
  [4, 1],
  [0, 9],
]); // => [['2', '1/5'], ['0', '3']]
```

### Scope

```ts
symSqrtm([
  ['a', 1],
  [0, 'a'],
]); // => [['sqrt(a)', '1/(2*sqrt(a))'], ['0', 'sqrt(a)']]
```

## See Also

[`symFunm`](../s-2/symFunm.md), [`symExpm`](../s-2/symExpm.md), [`symNthroot`](symNthroot.md).
