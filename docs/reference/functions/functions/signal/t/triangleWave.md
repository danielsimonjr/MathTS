# triangleWave

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
triangleWave(x: number, rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions): number
triangleWave(x: RealSeq, rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions): number[]
triangleWave(x: number | RealSeq, rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions): number | number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md)
<!-- END GENERATED -->

Triangle wave on the Wolfram convention.

## Details

- `triangleWave(x, rangeOrOpts?)` starts at 0 at `x = 0`, reaches the top of the range at a quarter period, the middle at half, and the bottom at three quarters, matching the Wolfram `TriangleWave[x]`.
- The default range is `[-1, 1]`; a second argument is a `[min, max]` range or `{ min, max, period, phase }`.

## Examples

### Basic Examples

```ts
triangleWave([0, 0.25, 0.5, 0.75]); // => [0, 1, 0, -1]
```

## See Also

[`sawtoothWave`](../s-1/sawtoothWave.md) does not fold back, and [`squareWave`](../s-2/squareWave.md) is the two-level wave.
