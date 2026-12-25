# symNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-factorizations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-factorizations.ts)

**Surfaces:** functions export

**Usage**

```ts
symNorm(A: SymArrayInput, p: SymNormOrder = 2): string
```

**See Also:** [`symOrth`](symOrth.md) · [`symPinv`](symPinv.md) · [`symQr`](symQr.md) · [`symRref`](symRref.md) · [`symSqrtm`](symSqrtm.md) · [`symSvd`](symSvd.md)
<!-- END GENERATED -->

The norm of a symbolic vector or matrix.

## Details

- `symNorm(A, p?)` computes the norm with symbols read as real numbers. For a vector any order works (2 default, 1, `Infinity`, `-Infinity`, `'fro'`, or an expression); for a matrix `1`, `2` (default), `Infinity` or `'fro'`.

## Examples

### Basic Examples

```ts
symNorm(['a', 'b']); // => 'sqrt(a^2 + b^2)'
symNorm(
  [
    [1, 2],
    [3, 4],
  ],
  'fro'
); // => 'sqrt(30)'
```

### Scope

```ts
symNorm([
  [1, 1],
  [0, 1],
]); // => 'sqrt(2)*sqrt(3 + sqrt(5))/2'
```

## See Also

[`symCond`](../s-2/symCond.md), [`symSvd`](symSvd.md), [`Normalize`](../n-o/Normalize.md).
