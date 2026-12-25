# vecmat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-products.ts)

**Surfaces:** functions export

**Usage**

```ts
vecmat(x: readonly number[] | Float64Array, A: readonly (readonly number[])[]): number[]
vecmat(x: PageArrayInput | Float64Array, A: PageArrayInput): unknown
```

**See Also:** [`matvec`](../m-n/matvec.md) · [`multiDot`](../m-n/multiDot.md) · [`pagelsqminnorm`](../p-1/pagelsqminnorm.md) · [`pagepinv`](../p-1/pagepinv.md) · [`tensorinv`](../t-u/tensorinv.md) · [`tensorsolve`](../t-u/tensorsolve.md) · [`vecdot`](vecdot.md)
<!-- END GENERATED -->

Vector-matrix product `xᴴ·A` (conjugating the vector).

## Details

- `vecmat(x, A)` computes the row-vector product with `x` conjugated: `(..., m)` vector over `(..., m, n)` matrix gives `(..., n)`, with the batch axes broadcasting; a length mismatch throws.

## Options

- None.

## Examples

### Basic Examples

```ts
vecmat(
  [1, 1],
  [
    [1, 2],
    [3, 4],
  ]
); // => [4, 6]
```

## See Also

[`vecdot`](vecdot.md) is the vector-vector case, and [`matvec`](../m-n/matvec.md) in this category applies from the left.
