# tensorsolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-products.ts)

**Surfaces:** functions export

**Usage**

```ts
tensorsolve(a: PageArrayInput, b: PageArrayInput, axes?: readonly number[]): unknown
```

**See Also:** [`matvec`](../m-n/matvec.md) · [`multiDot`](../m-n/multiDot.md) · [`pagelsqminnorm`](../p-1/pagelsqminnorm.md) · [`pagepinv`](../p-1/pagepinv.md) · [`tensorinv`](tensorinv.md) · [`vecdot`](../v-w/vecdot.md) · [`vecmat`](../v-w/vecmat.md)
<!-- END GENERATED -->

Solve `tensordot(a, x, axes) = b` for the array `x`.

## Details

- `tensorsolve(a, b, axes?)` treats `a` as the `b.shape + x.shape` coefficient array (after `axes` move to the end) and solves the flattened square system; the solution carries the free trailing shape of `a`.
- A shape mismatch or a singular system throws.

## Options

- None.

## Examples

### Basic Examples

```ts
const x = tensorsolve(
  [
    [2, 0],
    [0, 4],
  ],
  [2, 8]
);
x[0]; // => 1
x[1]; // => 2
```

## See Also

[`tensorinv`](tensorinv.md) inverts the map, and [`solveBatched`](../s-1/solveBatched.md) batched the same square core.
