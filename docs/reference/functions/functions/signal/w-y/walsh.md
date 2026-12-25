# walsh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
walsh(n: number, k: number): number[]
walsh(x: RealSeq, ordering?: FwhtOrdering): number[]
walsh(nOrX: number | RealSeq, kOrOrdering?: number | FwhtOrdering): number[]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md)
<!-- END GENERATED -->

Walsh function generator and Walsh-Hadamard transform.

## Details

- `walsh(n, k)` returns the `k`-th Walsh basis vector of order `n`: length `2^n`, entries `+1` and `-1`, in sequency order, with `0 <= k < 2^n`.
- `walsh(x, ordering?)` computes the Fast Walsh-Hadamard transform of a 1-D vector, delegating to `fwht`.
- The order `n` runs from 0 to 20.

## Examples

### Basic Examples

```ts
walsh(2, 3); // => [1, -1, 1, -1]
```

### Scope

```ts
walsh([1, 2, 3, 4]); // => [2.5, -1, 0, -0.5]
```

## See Also

[`fwht`](../f-3/fwht.md) is the transform with its own ordering names.
