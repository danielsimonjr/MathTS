# symTril

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
symTril(A: SymMatrixInput, k = 0): string[][]
```

**See Also:** [`symNthroot`](symNthroot.md) · [`symReshape`](symReshape.md) · [`symSort`](symSort.md) · [`symTranspose`](symTranspose.md) · [`symTriu`](symTriu.md) · [`symVertcat`](symVertcat.md)
<!-- END GENERATED -->

The lower triangular part of a symbolic matrix.

## Details

- `symTril(A, k?)` keeps the entries on and below the diagonal `k` (0 main diagonal, positive above it) and writes `'0'` elsewhere.

## Examples

### Basic Examples

```ts
symTril([
  ['a', 'b'],
  ['c', 'd'],
]); // => [['a', '0'], ['c', 'd']]
```

## See Also

[`symTriu`](symTriu.md), [`symDiag`](../s-2/symDiag.md), [`symReshape`](symReshape.md).
