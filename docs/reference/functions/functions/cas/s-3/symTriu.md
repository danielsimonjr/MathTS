# symTriu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
symTriu(A: SymMatrixInput, k = 0): string[][]
```

**See Also:** [`symNthroot`](symNthroot.md) · [`symReshape`](symReshape.md) · [`symSort`](symSort.md) · [`symTranspose`](symTranspose.md) · [`symTril`](symTril.md) · [`symVertcat`](symVertcat.md)
<!-- END GENERATED -->

The upper triangular part of a symbolic matrix.

## Details

- `symTriu(A, k?)` keeps the entries on and above the diagonal `k` and writes `'0'` elsewhere.

## Examples

### Basic Examples

```ts
symTriu(
  [
    ['a', 'b'],
    ['c', 'd'],
  ],
  1
); // => [['0', 'b'], ['0', '0']]
```

## See Also

[`symTril`](symTril.md), [`symDiag`](../s-2/symDiag.md), [`symReshape`](symReshape.md).
