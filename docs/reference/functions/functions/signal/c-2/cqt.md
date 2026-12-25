# cqt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-scale/band-splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-scale/band-splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
cqt(x: SignalInput, opts?: CqtOptions): CqtResult
```

**See Also:** [`ewt`](../e/ewt.md) · [`tqwt`](../t/tqwt.md)
<!-- END GENERATED -->

Constant-Q transform.

## Details

- `cqt(x, opts?)` is the nonstationary Gabor transform whose center frequencies grow by the ratio `2^(1 / binsPerOctave)`, with a symmetric band per center, so the quality factor is constant (MATLAB `cqt`, Velasco, Holighaus, Dörfler and Grill 2011).
- One band at 0 and one at half the sampling frequency cover the rest of the axis.
- Options: `samplingFrequency`, `binsPerOctave`, `frequencyLimits`, `window` and `transformType`.

## Examples

### Basic Examples

```ts
const q = cqt([0, 1, 0, -1], { samplingFrequency: 8 });
q.frequencies.length; // => 14
```

## See Also

[`ewt`](../e/ewt.md) adapts the bands to the peaks of the spectrum instead.
