# atleast2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
atleast2d(a: ArrayManipulationInput): ArrayManipulationOutput
atleast2d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput[]
atleast2d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput | ArrayManipulationOutput[]
```

**See Also:** [`atleast1d`](atleast1d.md) · [`atleast3d`](atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md) · [`permuteDims`](../p-1/permuteDims.md)
<!-- END GENERATED -->

Promote input to at least 2-D (`numpy.atleast_2d`).

## Details

- Scalars become `[1, 1]`, a length-`n` 1-D array becomes `[1, n]`, and rank-2+ inputs keep their shape.

## Examples

### Basic Examples

```ts
atleast2d([1, 2]); // => [[1, 2]]
```

## See Also

[[`atleast1d`](atleast1d.md)](atleast1d.md) and [[`atleast3d`](atleast3d.md)](atleast3d.md).
