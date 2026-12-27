# nyquist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/response-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/response-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
nyquist(sys: FrequencyCurveInput, w?: ControlVectorInput, options: CurveOptions = {}): NyquistResult
```

**See Also:** [`nichols`](nichols.md) · [`sigma`](../s-1/sigma.md) · [`systemBandwidth`](../s-1/systemBandwidth.md)
<!-- END GENERATED -->

Nyquist frequency response of one channel.

## Details

- Returns `{ re, im, w }`, the real and imaginary parts of the response at each frequency.
- `w` is in rad/s and defaults to an automatic grid.
- `options` selects the output and input channel and the number of points.
- A first-order lag at `1` rad/s reports `0.5 - 0.5 i`.

## Examples

### Basic Examples

```ts
const r = nyquist(tf([1], [1, 1]), [1]);
r.re; // => [0.5]
r.im; // => [-0.5]
```

## See Also

[`nichols`](nichols.md), [`nyquistGridLines`](nyquistGridLines.md), [`stabilityMargins`](../s-1/stabilityMargins.md).
