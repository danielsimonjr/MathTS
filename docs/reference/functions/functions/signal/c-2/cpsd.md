# cpsd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/welch-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/welch-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
cpsd(x: SignalInput, y: SignalInput, opts?: AveragedSpectrumOptions): CrossSpectrumResult
```

**See Also:** [`PeriodogramArray`](../p-1/PeriodogramArray.md) · [`pwelch`](../p-2/pwelch.md) · [`tfestimate`](../t/tfestimate.md) · [`welch`](../w-y/welch.md)
<!-- END GENERATED -->

Complex cross power spectral density (MATLAB convention).

## Details

- `cpsd(x, y, opts?)` averages `X · conj(Y)` over Welch segments with the defaults of MATLAB `cpsd`, matching MATLAB `cpsd`; the returned `csd` values are `Complex` objects.
- The transform convention holds `Pxy = X · conj(Y)`, the transform of `Rxy(m) = E{x(n + m) conj(y(n))}`; SciPy `csd(x, y)` is the complex conjugate of it.
- The segment options are those of `pwelch`.

## Examples

### Basic Examples

```ts
const c = cpsd([0, 1, 0, -1], [0, 1, 0, -1], { nperseg: 4 });
c.csd[0].re; // => 0.3972134156515934
```

## See Also

[`csd`](csd.md) is the SciPy convention of the same estimate, and [`coherence`](coherence.md) its normalized form.
