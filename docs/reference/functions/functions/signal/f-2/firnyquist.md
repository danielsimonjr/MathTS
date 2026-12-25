# firnyquist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/nyquist-fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/nyquist-fir.ts)

**Surfaces:** functions export

**Usage**

```ts
firnyquist(n: number | 'minorder', l: number, r: number, opts?: FirnyquistOptions): number[]
```

**See Also:** [`fireqint`](fireqint.md) · [`firhalfband`](firhalfband.md) · [`firpr2chfb`](firpr2chfb.md)
<!-- END GENERATED -->

Nyquist (l-band) FIR with an equiripple stopband.

## Details

- `firnyquist(n, l, r, opts?)` designs the order-`n` filter whose every `l`-th tap about the center is 0 and whose center tap is `1 / l`, so an interpolator keeps the input samples (MATLAB `firnyquist`).
- `r` is the roll-off in `(0, 1)`; `'minorder'` in place of `n` searches for the smallest order that meets `ripple`.

## Examples

### Basic Examples

```ts
firnyquist(10, 2, 0.5).length; // => 11
```

## See Also

[`fireqint`](../f-2/fireqint.md) leaves the transition bands free.
