# permuteArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
permuteArray(a: ArrayManipulationInput, order: readonly number[] | NumericTypedArray): ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteDims`](permuteDims.md)
<!-- END GENERATED -->

Permute the dimensions of an array with MATLAB `permute` semantics (0-based axes).

## Details

- `a` — Array input.
- [`order`](../o/order.md) — 0-based `dimorder`; subtract 1 from MATLAB's 1-based values.
- An [`order`](../o/order.md) longer than the rank appends trailing singleton axes first, matching MATLAB's rule.

## Examples

### Basic Examples

```ts
permuteArray(
  [
    [1, 2],
    [3, 4],
  ],
  [1, 0]
); // => [[1, 3], [2, 4]]
```

## See Also

[[`ipermute`](../i-1/ipermute.md)](../i-1/ipermute.md) inverts the permutation.
