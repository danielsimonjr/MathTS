# sigma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/frequency-analysis/response-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/frequency-analysis/response-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
sigma(sys: FrequencyCurveInput, w?: ControlVectorInput, type: SigmaType = 0): SigmaResult
```

**See Also:** [`nichols`](../n-o/nichols.md) · [`nyquist`](../n-o/nyquist.md) · [`systemBandwidth`](systemBandwidth.md)
<!-- END GENERATED -->

Singular values of the frequency response.

## Details

- `type` selects the matrix: `0` for `H`, `1` for `H^-1`, `2` for `I + H` and `3` for `I + H^-1`; the last three need a square model.
- Returns `{ sv, w }`, one singular-value list per frequency.
- Transport delays are included.
- A first-order lag at zero and one rad/s gives `1` and `0.7071`.

## Examples

### Basic Examples

```ts
sigma(tf([1], [1, 1]), [0, 1]).sv; // => [[1,0.7071067811865477]]
```

## See Also

[`bode`](../a-c/bode.md), [`getPeakGain`](../e-h/getPeakGain.md), [`hinfNorm`](../e-h/hinfNorm.md).
