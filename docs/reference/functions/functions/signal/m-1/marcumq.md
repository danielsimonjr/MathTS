# marcumq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
marcumq(a: number, b: number, m?: number): number
marcumq(a: number | RealSeq, b: number | RealSeq, m?: number): number | number[]
marcumq(a: number | RealSeq, b: number | RealSeq, m: number = 1): number | number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`modulate`](modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md) · [`sawtoothWave`](../s-1/sawtoothWave.md)
<!-- END GENERATED -->

Generalized Marcum Q-function.

## Details

- `marcumq(a, b, m?)` computes `Q_m(a, b)`, the survival function of the noncentral chi-squared distribution with `df = 2 m` at `b²` and noncentrality `a²`, by the series of Marcum with a regularized incomplete gamma of the Lanzcos approximation.
- `a` and `b` are non-negative (scalars or arrays of one shared length); the order `m` runs from 1 (default).
- With `a = 0` the function falls back to the central chi tail `exp(-b² / 2)` at `m = 1`.

## Examples

### Basic Examples

```ts
marcumq(0, 3); // => 0.011108996538242316
```

### Scope

```ts
marcumq(0, 0); // => 1
```

## See Also

The `statistics` package holds the chi-squared distributions this function relates to.
