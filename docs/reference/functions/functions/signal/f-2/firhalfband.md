# firhalfband

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/nyquist-fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/nyquist-fir.ts)

**Surfaces:** functions export

**Usage**

```ts
firhalfband(n: number | 'minorder', opts: FirhalfbandOptions): number[]
```

**See Also:** [`fireqint`](fireqint.md) · [`firnyquist`](firnyquist.md) · [`firpr2chfb`](firpr2chfb.md)
<!-- END GENERATED -->

Half-band FIR design (MATLAB form).

## Details

- `firhalfband(n, opts)` designs the order-`n` half-band FIR from the `passband` edge and `ripple` (in that form the window option), or `firhalfband(n, win)` from a window; `'minorder'` searches the smallest order that meets a ripple (MATLAB `firhalfband`).
- Except at the center, every second tap is 0, and the amplitudes at `f` and `1 - f` add to 1.

## Examples

### Basic Examples

```ts
firhalfband(10, { passband: 0.4 }).length; // => 11
```

## See Also

[`designHalfbandFIR`](../d-1/designHalfbandFIR.md) is the equiripple form with the transition-width options.
