# symRank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symRank(A: SymMatrixInput): number
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](../s-2/symChol.md) · [`symColspace`](../s-2/symColspace.md) · [`symCond`](../s-2/symCond.md)
<!-- END GENERATED -->

Find the rank of a symbolic matrix.

## Details

- The rank counts the pivots in exact row reduction. Duplicate rows or columns contribute only once to the dimension of the span.

## Examples

### Basic Examples

```ts
symRank([
  [1, 2],
  [2, 4],
]); // => 1
```

### Scope

The two columns agree for every value of `a`.

```ts
symRank([
  ['a', 'a'],
  [1, 1],
]); // => 1
```

## See Also

[`symRref`](symRref.md), [`symColspace`](../s-2/symColspace.md), [`symPinv`](symPinv.md).
