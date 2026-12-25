# symTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
symTranspose(A: SymArrayInput): string[][]
```

**See Also:** [`symNthroot`](symNthroot.md) · [`symReshape`](symReshape.md) · [`symSort`](symSort.md) · [`symTril`](symTril.md) · [`symTriu`](symTriu.md) · [`symVertcat`](symVertcat.md)
<!-- END GENERATED -->

The transpose of a symbolic matrix, without conjugation.

## Details

- `symTranspose(A)` swaps the rows and the columns; only `symCtranspose` conjugates.

## Examples

### Basic Examples

```ts
symTranspose([
  ['a', 'b'],
  ['c', 'd'],
]); // => [['a', 'c'], ['b', 'd']]
```

## See Also

[`symCtranspose`](../s-2/symCtranspose.md), [`symTril`](symTril.md), [`symTriu`](symTriu.md).
