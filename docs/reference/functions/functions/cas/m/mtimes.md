# mtimes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
mtimes(a: unknown, b: unknown): unknown
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isequaln`](../i-2/isequaln.md) · [`isfinite`](../i-2/isfinite.md)
<!-- END GENERATED -->

Mathematical multiplication of matrices.

## Details

- `mtimes(A, B, ...)` multiplies the matrix operands in order; numeric arrays multiply numerically, symbolic matrices symbolically.

## Examples

### Basic Examples

```ts
mtimes(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[1, 2], [3, 4]]
```

## See Also

[`colon`](../c-1/colon.md), [`ldivide`](../j-l/ldivide.md), [`symInv`](../s-2/symInv.md).
