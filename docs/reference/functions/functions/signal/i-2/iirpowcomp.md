# iirpowcomp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/coupled-allpass.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/coupled-allpass.ts)

**Surfaces:** functions export

**Usage**

```ts
iirpowcomp(b: RealVec, a: RealVec): PowerComplement
```

**See Also:** [`allpass2wdf`](../a/allpass2wdf.md) · [`ca2tf`](../c-1/ca2tf.md) · [`cl2tf`](../c-2/cl2tf.md) · [`tf2ca`](../t/tf2ca.md) · [`tf2cl`](../t/tf2cl.md) · [`wdf2allpass`](../w-y/wdf2allpass.md)
<!-- END GENERATED -->

Power-complementary IIR filter.

## Details

- `iirpowcomp(b, a)` computes the power-complementary filter `G = bp / ap` with `|H|² + |G|² = 1`, matching MATLAB `iirpowcomp`.
- A lowpass filter gives a highpass filter with the same 3 dB frequency; when `1 - |H|²` is not the square of a filter of the same order, the call throws.
- The result is `{ bp, ap, c }` with the gain `c` a `Complex` value.

## Examples

### Basic Examples

```ts
const e5 = ellip(5, 1, 40, 0.4);
iirpowcomp(e5.b, e5.a).ap.length; // => 6
```

## See Also

[`designHalfbandIIR`](../d-1/designHalfbandIIR.md) designs power-complementary half-band branches directly.
