# symQr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-factorizations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-factorizations.ts)

**Surfaces:** functions export

**Usage**

```ts
symQr(A: SymMatrixInput, size: 'full' | 'econ' = 'full'): SymbolicQrResult
```

**See Also:** [`symNorm`](symNorm.md) · [`symOrth`](symOrth.md) · [`symPinv`](symPinv.md) · [`symRref`](symRref.md) · [`symSqrtm`](symSqrtm.md) · [`symSvd`](symSvd.md)
<!-- END GENERATED -->

The QR factorization of a symbolic matrix.

## Details

- `symQr(A, size?)` factors `A = Q*R` with orthonormal `Q` columns by Gram-Schmidt, exactly; the diagonal of `R` is not negative.
- `size` is `'full'` (default, square `Q`) or `'econ'` (`min(m, n)` columns).

## Examples

### Basic Examples

```ts
symQr([
  [3, 1],
  [4, 2],
])['Q']; // => [['3/5', '-4/5'], ['4/5', '3/5']]
symQr([
  [3, 1],
  [4, 2],
])['R']; // => [['5', '11/5'], ['0', '2/5']]
```

## See Also

[`symChol`](../s-2/symChol.md), [`symLu`](../s-2/symLu.md), [`symOrth`](symOrth.md).
