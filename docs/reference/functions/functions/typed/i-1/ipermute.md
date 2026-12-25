# ipermute

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
ipermute(a: ArrayManipulationInput, order: readonly number[] | NumericTypedArray): ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md) · [`permuteDims`](../p-1/permuteDims.md)
<!-- END GENERATED -->

Inverse-permute the dimensions of an array (MATLAB [`ipermute`](ipermute.md)).

## Details

- `B` — Array input.
- [`order`](../o/order.md) — The 0-based `dimorder` to invert; `ipermute(permute(A, order), order) === A`.

## Examples

### Basic Examples

```ts
ipermute(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 0]
); // => [[1, 3], [2, 4]]
```

## See Also

[`permuteArray`](../p-1/permuteArray.md) applies the permutation.
