# unshiftdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
unshiftdata(x: SignalNestedNumberArray, perm: readonly number[] | null, nshifts: number = 0): SignalNestedNumberArray
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md)
<!-- END GENERATED -->

Undo a dimension shift.

## Details

- `unshiftdata(x, perm, nshifts?)` applies the inverse permutation of a `shiftdata` result.
- With `perm`, its length must equal the number of dimensions and its entries a 1-based permutation; with `nshifts` it moves that many trailing singleton dimensions back to the front.

## Examples

### Basic Examples

```ts
const s = shiftdata([[1, 2]], 2);
unshiftdata(s.x, s.perm, s.nshifts); // => [[1, 2]]
```

## See Also

[`shiftdata`](../s-1/shiftdata.md) is the forward shift.
