# outer2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
outer2d(a: unknown, b: unknown): number[][]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Outer product of two (nested) numeric arrays.

## Details

- `outer2d(a, b)` flattens both operands to vectors and returns the `|a| × |b|` matrix of pairwise products.

## Options

- None.

## Examples

### Basic Examples

```ts
outer2d([1, 2], [3, 4]); // => [[3, 4], [6, 8]]
```

## See Also

[`innerProduct`](../g-i/innerProduct.md) contracts instead of expanding, and [`matmulBatched`](../m-n/matmulBatched.md) multiplies stacks.
