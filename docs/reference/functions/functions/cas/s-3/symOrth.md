# symOrth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-factorizations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-factorizations.ts)

**Surfaces:** functions export

**Usage**

```ts
symOrth(A: SymMatrixInput, options: SymOrthOptions = {}): string[][]
```

**See Also:** [`symNorm`](symNorm.md) · [`symPinv`](symPinv.md) · [`symQr`](symQr.md) · [`symRref`](symRref.md) · [`symSqrtm`](symSqrtm.md) · [`symSvd`](symSvd.md)
<!-- END GENERATED -->

Orthogonal columns of a symbolic matrix.

## Details

- `symOrth(A, options?)` returns a matrix with one column per dimension of the span of the columns; `options.normalize: false` skips the normalization and gives orthogonal columns only.

## Examples

### Basic Examples

```ts
symOrth([
  [1, 2],
  [2, 4],
]); // => [['sqrt(5)/5'], ['2*sqrt(5)/5']]
```

## See Also

[`symQr`](symQr.md), [`symRank`](symRank.md), [`symPinv`](symPinv.md).
