# symPinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-factorizations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-factorizations.ts)

**Surfaces:** functions export

**Usage**

```ts
symPinv(A: SymMatrixInput): string[][]
```

**See Also:** [`symNorm`](symNorm.md) · [`symOrth`](symOrth.md) · [`symQr`](symQr.md) · [`symRref`](symRref.md) · [`symSqrtm`](symSqrtm.md) · [`symSvd`](symSvd.md)
<!-- END GENERATED -->

The Moore-Penrose inverse of a symbolic matrix.

## Details

- `symPinv(A)` computes the pseudoinverse from a rank factorization; a matrix with no pivots gives the zero matrix of fitting shape.

## Examples

### Basic Examples

```ts
symPinv([['a'], ['b']]); // => [['a/(a^2 + b^2)', 'b/(a^2 + b^2)']]
```

## See Also

[`symInv`](../s-2/symInv.md), [`symRref`](symRref.md), [`symRank`](symRank.md).
