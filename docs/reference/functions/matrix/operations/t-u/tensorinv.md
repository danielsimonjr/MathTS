# tensorinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-products.ts)

**Surfaces:** functions export

**Usage**

```ts
tensorinv(a: PageArrayInput, ind?: number): unknown
```

**See Also:** [`matvec`](../m/matvec.md) · [`multiDot`](../m/multiDot.md) · [`pagelsqminnorm`](../p-1/pagelsqminnorm.md) · [`pagepinv`](../p-1/pagepinv.md) · [`tensorsolve`](tensorsolve.md) · [`vecdot`](../v-w/vecdot.md) · [`vecmat`](../v-w/vecmat.md)
<!-- END GENERATED -->

Inverse of an array as a linear map between tensors.

## Details

- `tensorinv(a, ind?)` treats `a` as the flattened `head × tail` linear map (`head` = the first `ind` axes, default `2`) and returns the inverse with the axes swapped: shape `a.shape[ind:] + a.shape[:ind]`.
- The head and tail products must agree and the map must be nonsingular.

## Options

- None.

## Examples

### Basic Examples

```ts
tensorinv([[4]]); // => [[0.25]]
```

## See Also

[`tensorsolve`](tensorsolve.md) solves one system, and [`inv`](../../../functions/factories/i-l/inv.md)-style dense inverses live in the bridge category.
