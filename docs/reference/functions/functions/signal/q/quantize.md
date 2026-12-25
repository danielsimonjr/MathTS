# quantize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
quantize(v: RealSeq, levelsSpec: number | RealSeq): number[]
quantize(v: readonly (readonly number[])[], levelsSpec: number | RealSeq): number[][]
quantize(v: RealSeq | readonly (readonly number[])[], levelsSpec: number | RealSeq): number[] | number[][]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`shiftdata`](../s-1/shiftdata.md) · [`standardize`](../s-2/standardize.md)
<!-- END GENERATED -->

Snap values to quantization levels.

## Details

- `quantize(v, levelsSpec)` quantizes a vector or a matrix to a codebook.
- A positive integer `levelsSpec` divides the range `[min(v), max(v)]` into `levelsSpec` levels; an ascending array of levels snaps each entry to the nearest one (PTC Mathcad `quantize`).
- The shape of the input is kept; a constant or empty input returns itself.

## Examples

### Basic Examples

```ts
quantize([1, 2, 3], 2); // => [1, 1, 3]
```

### Scope

```ts
quantize([1, 2, 3], [1, 4]); // => [1, 1, 4]
```

## See Also

[`uencode`](../u-v/uencode.md) quantizes to an integer bit depth instead.
