# buffer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
buffer(x: RealSeq, n: number, p: number = 0, opt?: 'nodelay' | RealSeq | number): BufferResult
```

**See Also:** [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md) · [`standardize`](../s-2/standardize.md)
<!-- END GENERATED -->

Partition a signal into overlapping or underlapping frames.

## Details

- `buffer(x, n, p?, opt?)` fills the matrix `y[row][col]` with sample `row` of frame `col`, matching MATLAB `buffer(x, n, p, opt)`.
- `p > 0` is the overlap of `p` samples, `p = 0` the contiguous frames, and `p < 0` skips `-p` samples between frames.
- `opt` is `'nodelay'` (the first frame begins at `x[0]`), an initial-condition vector of length `p`, or an initial skip count in `[0, -p]`.
- The result is `{ y, z, opt }`: the full frames, the trailing samples of the last incomplete frame, and the state to continue with.

## Examples

### Basic Examples

```ts
const b = buffer([1, 2, 3, 4, 5], 2, 1, 'nodelay');
b.y; // => [[1, 2, 3, 4], [2, 3, 4, 5]]
b.z; // => []
```

## See Also

[`framesig`](../f-3/framesig.md) frames with a window instead.
