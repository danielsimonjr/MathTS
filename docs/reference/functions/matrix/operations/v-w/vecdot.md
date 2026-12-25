# vecdot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-products.ts)

**Surfaces:** functions export

**Usage**

```ts
vecdot(a: readonly number[] | Float64Array, b: readonly number[] | Float64Array, axis?: number): number
vecdot(a: PageArrayInput | Float64Array, b: PageArrayInput | Float64Array, axis?: number): unknown
```

**See Also:** [`matvec`](../m-n/matvec.md) · [`multiDot`](../m-n/multiDot.md) · [`pagelsqminnorm`](../p-1/pagelsqminnorm.md) · [`pagepinv`](../p-1/pagepinv.md) · [`tensorinv`](../t-u/tensorinv.md) · [`tensorsolve`](../t-u/tensorsolve.md) · [`vecmat`](vecmat.md)
<!-- END GENERATED -->

Dot product along one axis of two arrays (conjugating the first).

## Details

- `vecdot(a, b, axis?)` sums `conj(a)·b` along the named axis (default `-1`); vectors give a scalar (`Complex` for complex entries) and the remaining axes broadcast.
- Vector lengths along the axis must agree.

## Options

- None.

## Examples

### Basic Examples

```ts
vecdot([1, 2, 3], [4, 5, 6]); // => 32
```

### Scope

```ts
vecdot(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 1]
); // => [3, 7]
```

## See Also

[`vecmat`](vecmat.md) applies the vector to a matrix, and [`innerProduct`](../g-i/innerProduct.md) contracts the last axes of higher-rank inputs.
