# shiftdim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/reshaping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/reshaping.ts)

**Surfaces:** functions export

**Usage**

```ts
shiftdim(a: ArrayManipulationInput): ShiftdimResult
shiftdim(a: ArrayManipulationInput, n: number): ArrayManipulationOutput
shiftdim(a: ArrayManipulationInput, n?: number): ShiftdimResult | ArrayManipulationOutput
shiftdim(a: ArrayManipulationInput, n?: number): ShiftdimResult | ArrayManipulationOutput
```

**See Also:** [`atleast1d`](../a-2/atleast1d.md) · [`atleast2d`](../a-2/atleast2d.md) · [`atleast3d`](../a-2/atleast3d.md) · [`expandDims`](../e-1/expandDims.md) · [`ipermute`](../i-1/ipermute.md) · [`matrixTranspose`](../m-1/matrixTranspose.md) · [`moveaxis`](../m-1/moveaxis.md) · [`permuteArray`](../p-1/permuteArray.md)
<!-- END GENERATED -->

Shift dimensions left, prepend singleton axes, or strip leading singleton axes (MATLAB [`shiftdim`](shiftdim.md)).

## Details

- `a` — Array input.
- With no `n`, returns `{ result, nshifts }` after stripping leading length-1 axes; `shiftdim(result, -nshifts)` restores the shape.
- `n > 0` circularly shifts dimensions left by `n`; `n < 0` prepends `-n` singleton axes; `n = 0` copies.

## Examples

### Basic Examples

```ts
shiftdim([1, 2, 3]); // => { result: [1, 2, 3], nshifts: 0 }
```

## See Also

[`expandDims`](../e-1/expandDims.md) adds an axis, [`squeezeAxis`](../s-2/squeezeAxis.md) removes one.
