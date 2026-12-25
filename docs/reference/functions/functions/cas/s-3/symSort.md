# symSort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-arrays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-arrays.ts)

**Surfaces:** functions export

**Usage**

```ts
symSort(A: readonly SymEntryInput[], options?: SymSortOptions): SymSortResult<string[]>
symSort(A: SymMatrixInput, options?: SymSortOptions): SymSortResult<string[][]>
symSort(A: SymArrayInput, options: SymSortOptions = {}): SymSortResult<string[]> | SymSortResult<string[][]>
```

**See Also:** [`symNthroot`](symNthroot.md) · [`symReshape`](symReshape.md) · [`symTranspose`](symTranspose.md) · [`symTril`](symTril.md) · [`symTriu`](symTriu.md) · [`symVertcat`](symVertcat.md)
<!-- END GENERATED -->

Sort symbolic entries.

## Details

- `symSort(A, options?)` sorts a list (or the columns or rows of a matrix) of entries: exact numbers by value, then expressions by text; `options.direction` is `'ascend'` (default) or `'descend'`, and `options.dim` is 1 or 2.
- Returns `{ values, positions }` with the 0-based positions in the input.

## Examples

### Basic Examples

```ts
symSort([7, 'c', '1/2', 'sqrt(2)', 'a']).values; // => ['1/2', 'sqrt(2)', '7', 'a', 'c']
```

### Scope

```ts
symSort(
  [
    [3, 1],
    [1, 4],
  ],
  { dim: 2 }
).values; // => [['1', '3'], ['1', '4']]
```

## See Also

[`symCat`](../s-2/symCat.md), [`symReshape`](symReshape.md), [`colon`](../c-1/colon.md).
