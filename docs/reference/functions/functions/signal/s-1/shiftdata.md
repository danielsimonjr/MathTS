# shiftdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
shiftdata(x: SignalNestedNumberArray, dim?: number): ShiftDataResult
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`standardize`](../s-2/standardize.md)
<!-- END GENERATED -->

Shift data so the working dimension is first.

## Details

- `shiftdata(x, dim?)` moves dimension `dim` (1-based) to axis 0 through the permutation it returns in `perm`, matching MATLAB `shiftdata`.
- Without `dim` it shifts leading singleton dimensions to the end and reports their number in `nshifts`.
- The result is `{ x, perm, nshifts }`; `unshiftdata` reads it back.

## Examples

### Basic Examples

```ts
const s = shiftdata([[1, 2]], 2);
s.x; // => [[1], [2]]
s.perm; // => [2, 1]
```

## See Also

[`unshiftdata`](../u-v/unshiftdata.md) undoes the shift.
