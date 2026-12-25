# tripuls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
tripuls(t: number, w?: number, s?: number): number
tripuls(t: RealSeq, w?: number, s?: number): number[]
tripuls(t: number | RealSeq, w: number = 1, s: number = 0): number | number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md)
<!-- END GENERATED -->

Aperiodic triangular pulse.

## Details

- `tripuls(t, w?, s?)` builds a unit triangle pulse spanning `(-w / 2, w / 2)` with its peak at `t = s · w / 2`.
- The width `w` must be positive (default 1), and the skew `s` lies in `[-1, 1]` (default 0, symmetric).

## Examples

### Basic Examples

```ts
tripuls(0); // => 1
tripuls(0.5); // => 0
```

## See Also

[`rectpuls`](../r-1/rectpuls.md) is the flat pulse, and [`pulstran`](../p-2/pulstran.md) repeats a pulse.
