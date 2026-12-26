# iircomb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/iir-comb-gammatone.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/iir-comb-gammatone.ts)

**Surfaces:** functions export

**Usage**

```ts
iircomb(w0: number, Q: number, ftypeOrOpts?: 'notch' | 'peak' | IircombOptions, fs?: number, opts?: { passZero?: boolean; }): BaFilter
```

**See Also:** [`bandStopObj`](../b-1/bandStopObj.md) · [`gammatone`](../g-h/gammatone.md)
<!-- END GENERATED -->

IIR comb filter with notches or peaks.

## Details

- `iircomb(w0, Q, ftypeOrOpts?, fs?, opts?)` designs `{ b, a }` with notches (`'notch'`, default) or peaks (`'peak'`) at the multiples of the fundamental `w0`, matching `scipy.signal.iircomb`.
- `Q` is the quality factor: `w0` over the -3 dB bandwidth; both `fs` (default 2, so the frequencies are fractions of Nyquist) and `w0` must satisfy `0 < w0 < fs / 2`, with `fs` an integer multiple of `w0`.
- `{ passZero: true }` puts the notch or peak at frequency zero, and `{ ab }` measures the bandwidth at that attenuation in dB instead of the -3 dB width.
- Both coefficient arrays have the length `fs / w0 + 1`.

## Examples

### Basic Examples

```ts
const f = iircomb(20, 30, 'notch', 200);
f.b.length; // => 11
```

## See Also

[`gammatone`](../g-h/gammatone.md) designs the auditory filter next door.
