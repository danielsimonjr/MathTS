# symReshape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
symReshape(A: SymArrayInput, m: number | null, n: number | null): string[][]
```

**See Also:** [`symNthroot`](symNthroot.md) · [`symSort`](symSort.md) · [`symTranspose`](symTranspose.md) · [`symTril`](symTril.md) · [`symTriu`](symTriu.md) · [`symVertcat`](symVertcat.md)
<!-- END GENERATED -->

A symbolic matrix in another shape.

## Details

- `symReshape(A, m, n)` gives the entries in another shape, read and written column by column as in MATLAB; `m` or `n` can be `null` to infer it from the other size.

## Examples

### Basic Examples

```ts
symReshape(
  [
    ['a', 'b'],
    ['c', 'd'],
  ],
  1,
  4
); // => [['a', 'c', 'b', 'd']]
```

## See Also

[`symCat`](../s-2/symCat.md), [`symSort`](symSort.md), [`symDiag`](../s-2/symDiag.md).
