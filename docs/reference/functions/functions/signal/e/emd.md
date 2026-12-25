# emd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
emd(x: unknown, opts?: EmdOptions): EmdResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md) · [`vmd`](../u-v/vmd.md)
<!-- END GENERATED -->

Empirical Mode Decomposition.

## Details

- `emd(x, opts?)` sifts Intrinsic Mode Functions from the real signal with natural cubic-spline envelopes of its local extrema.
- The decomposition is exact: the sum of the IMFs plus the `residual` equals `x` sample for sample.
- The sifting of one IMF stops when the Cauchy criterion `sum |mean|² / sum |h|²` falls below `siftRelativeTolerance` (default 0.2) or after `siftMaxIterations` (default 100) rounds.
- `maxNumImf` caps the number of IMFs (default 10); a signal with fewer than two maxima or two minima gives no IMF, and the residual carries the whole signal.

## Examples

### Basic Examples

```ts
const e = emd([1, 5, 1, 5, 1, 5, 1]);
e.imf.length; // => 1
e.residual; // => [3, 3, 3, 3, 3, 3, 3]
```

### Possible Issues

A short signal with fewer than two interior maxima and two interior minima extracts no IMF: the residual is the signal.

## See Also

[`hht`](../g-h/hht.md) turns the IMFs into the Hilbert spectrum, and [`vmd`](../u-v/vmd.md) is the variational decomposition.
