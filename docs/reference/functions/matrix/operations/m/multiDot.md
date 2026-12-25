# multiDot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-products.ts)

**Surfaces:** functions export

**Usage**

```ts
multiDot(arrays: readonly (PageArrayInput | Float64Array)[]): unknown
```

**See Also:** [`matvec`](matvec.md) · [`pagelsqminnorm`](../p-1/pagelsqminnorm.md) · [`pagepinv`](../p-1/pagepinv.md) · [`tensorinv`](../t-u/tensorinv.md) · [`tensorsolve`](../t-u/tensorsolve.md) · [`vecdot`](../v-w/vecdot.md) · [`vecmat`](../v-w/vecmat.md)
<!-- END GENERATED -->

Multiply a chain of matrices with the optimal bracketing.

## Details

- `multiDot(arrays)` multiplies 2-D factors (the first and last may be vectors) left to right in the order the classic dynamic-programming bracketing found cheapest — NumPy `multi_dot` semantics.
- The chain must be dimensionally consistent; at least two arrays are required.

## Options

- None.

## Examples

### Basic Examples

```ts
multiDot([
  [
    [1, 0],
    [0, 2],
  ],
  [
    [3, 4],
    [5, 6],
  ],
  [7, 8],
]); // => [53, 166]
```

## See Also

[`matmulBatched`](matmulBatched.md) batches two factors, and [`matvec`](matvec.md) applies one vector.
