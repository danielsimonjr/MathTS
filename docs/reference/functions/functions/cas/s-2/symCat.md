# symCat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
symCat(dim: number, ...arrays: unknown[]): unknown[] | SymbolicMatrix
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md)
<!-- END GENERATED -->

Concatenate symbolic arrays along a dimension.

## Details

- `symCat(dim, A, B, ...)` concatenates along 1-based `dim`: 1 stacks rows, 2 appends columns; it returns an array, or a `SymbolicMatrix` when a symbolic entry appears.

## Examples

### Basic Examples

```ts
symCat(1, [1, 2], [3, 4]); // => [[1, 2], [3, 4]]
symCat(2, [1, 2], [3, 4]); // => [1, 2, 3, 4]
```

## See Also

[`symVertcat`](../s-3/symVertcat.md), [`symReshape`](../s-3/symReshape.md), [`symSort`](../s-3/symSort.md).
