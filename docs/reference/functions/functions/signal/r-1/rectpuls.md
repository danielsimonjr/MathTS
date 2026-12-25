# rectpuls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
rectpuls(t: number, w?: number): number
rectpuls(t: RealSeq, w?: number): number[]
rectpuls(t: number | RealSeq, w: number = 1): number | number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`sawtoothWave`](../s-1/sawtoothWave.md)
<!-- END GENERATED -->

Aperiodic rectangular pulse.

## Details

- `rectpuls(t, w?)` returns 1 on the half-open interval `-w / 2 <= t < w / 2` and 0 elsewhere.
- The width `w` must be positive (default 1).

## Examples

### Basic Examples

```ts
rectpuls(0.25); // => 1
rectpuls(0.5); // => 0
```

## See Also

[`tripuls`](../t/tripuls.md) shapes the same interval as a triangle, and [`pulstran`](../p-2/pulstran.md) repeats a pulse.
