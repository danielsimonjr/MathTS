# symRref

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-factorizations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-factorizations.ts)

**Surfaces:** functions export

**Usage**

```ts
symRref(A: SymMatrixInput): string[][]
```

**See Also:** [`symNorm`](symNorm.md) · [`symOrth`](symOrth.md) · [`symPinv`](symPinv.md) · [`symQr`](symQr.md) · [`symSqrtm`](symSqrtm.md) · [`symSvd`](symSvd.md)
<!-- END GENERATED -->

The reduced row echelon form of a symbolic matrix.

## Details

- `symRref(A)` reduces the rows exactly; a matrix whose determinant is parameter-dependent still reduces symbolically (the numeric `rref` stays on numbers).

## Examples

### Basic Examples

```ts
symRref([
  [3, 1, 1],
  [1, 3, 2],
]); // => [['1', '0', '1/8'], ['0', '1', '5/8']]
```

## See Also

[`symColspace`](../s-2/symColspace.md), [`symRank`](symRank.md), [`symPinv`](symPinv.md).
