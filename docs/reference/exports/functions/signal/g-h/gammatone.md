# gammatone

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/iir-comb-gammatone.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/iir-comb-gammatone.ts)

**Surfaces:** functions export

**Usage**

```ts
gammatone(freq: number, ftype: 'fir' | 'iir', opts?: GammatoneOptions): BaFilter
```

**See Also:** [`bandStopObj`](../b-1/bandStopObj.md) · [`iircomb`](../i-1/iircomb.md)
<!-- END GENERATED -->

Gammatone filter, a model of the human auditory filter.

## Details

- `gammatone(freq, ftype, opts?)` designs `{ b, a }` at the center frequency `freq`, with the bandwidth `1.019 ERB(freq)`.
- `'iir'` is Slaney's fourth-order digital filter with five numerator and nine denominator coefficients (`{ fs }` required for a meaningful bandwidth; default 2).
- `'fir'` samples the gammatone impulse response, with `{ order }` (1 to 24, default 4) and `{ numtaps }` (default `max(floor(0.015 fs), 15)`); they have no meaning for `'iir'`.
- `freq` must lie between 0 and `fs / 2`.

## Examples

### Basic Examples

```ts
gammatone(440, 'iir', { fs: 16000 }).a.length; // => 9
```

### Scope

```ts
gammatone(440, 'fir', { fs: 16000, order: 4, numtaps: 15 }).b.length; // => 15
```

## See Also

[`iircomb`](../i-1/iircomb.md) designs the periodic-notch relative of this auditory filter.
