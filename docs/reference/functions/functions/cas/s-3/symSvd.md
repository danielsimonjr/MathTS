# symSvd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-factorizations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-factorizations.ts)

**Surfaces:** functions export

**Usage**

```ts
symSvd(A: SymMatrixInput): SymbolicSvdResult
```

**See Also:** [`symNorm`](symNorm.md) · [`symOrth`](symOrth.md) · [`symPinv`](symPinv.md) · [`symQr`](symQr.md) · [`symRref`](symRref.md) · [`symSqrtm`](symSqrtm.md)
<!-- END GENERATED -->

The singular value decomposition of a symbolic matrix.

## Details

- `symSvd(A)` returns the exact factorization `A = U*S*V'` for `min(m, n)` singular values; a value of degree 5 or more is written as `sqrt(Root([c0, c1, ...], k))`.

## Examples

### Basic Examples

```ts
symSvd([
  [1, 2],
  [2, 4],
]).values; // => ['5', '0']
```

### Scope

```ts
symSvd([
  ['a', 0],
  [0, 2],
]).values; // => ['abs(a)', '2']
```

## See Also

[`symEig`](../s-2/symEig.md), [`symNorm`](symNorm.md), [`symCond`](../s-2/symCond.md).
