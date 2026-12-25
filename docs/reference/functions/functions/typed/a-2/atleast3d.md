# atleast3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
atleast3d(a: ArrayManipulationInput): ArrayManipulationOutput
atleast3d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput[]
atleast3d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput | ArrayManipulationOutput[]
```

**See Also:** [`atleast1d`](atleast1d.md) · [`atleast2d`](atleast2d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md) · [`permuteDims`](../p-1/permuteDims.md)
<!-- END GENERATED -->

Promote input to at least 3-D (`numpy.atleast_3d`).

## Details

- Scalars become `[1, 1, 1]`, `[n]` becomes `[1, n, 1]`, `[m, n]` becomes `[m, n, 1]`, and rank-3+ inputs keep their shape.

## Examples

### Basic Examples

```ts
atleast3d([1, 2]); // => [[[1], [2]]]
```

## See Also

[[`atleast1d`](atleast1d.md)](atleast1d.md) and [[`atleast2d`](atleast2d.md)](atleast2d.md).
