# atleast1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
atleast1d(a: ArrayManipulationInput): ArrayManipulationOutput
atleast1d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput[]
atleast1d(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput | ArrayManipulationOutput[]
```

**See Also:** [`atleast2d`](atleast2d.md) · [`atleast3d`](atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md) · [`permuteDims`](../p-1/permuteDims.md)
<!-- END GENERATED -->

Promote input to at least 1-D (`numpy.atleast_1d`).

## Details

- `inputs` — Scalars and arrays; every scalar becomes a one-element array.

## Examples

### Basic Examples

```ts
atleast1d(5); // => [5]
```

## See Also

[[`atleast2d`](atleast2d.md)](atleast2d.md) and [[`atleast3d`](atleast3d.md)](atleast3d.md) promote further.
