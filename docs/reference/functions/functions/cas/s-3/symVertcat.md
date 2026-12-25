# symVertcat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
symVertcat(...matrices: SymArrayInput[]): string[][]
```

**See Also:** [`symNthroot`](symNthroot.md) · [`symReshape`](symReshape.md) · [`symSort`](symSort.md) · [`symTranspose`](symTranspose.md) · [`symTril`](symTril.md) · [`symTriu`](symTriu.md)
<!-- END GENERATED -->

Vertical concatenation of symbolic rows.

## Details

- `symVertcat(...rows)` stacks the rows; the row lengths must agree.
- `symCat(1, ...)` does the same through the dimension argument.

## Examples

### Basic Examples

```ts
symVertcat([['a', 'b']], [['c', 'd']]); // => [['a', 'b'], ['c', 'd']]
```

## See Also

[`symCat`](../s-2/symCat.md), [`symReshape`](symReshape.md), [`symSort`](symSort.md).
