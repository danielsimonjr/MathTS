# wdf2allpass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/coupled-allpass.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/coupled-allpass.ts)

**Surfaces:** functions export

**Usage**

```ts
wdf2allpass(w: readonly number[]): number[]
wdf2allpass(w: Sections): number[][]
wdf2allpass(w: readonly number[] | Sections): number[] | number[][]
```

**See Also:** [`allpass2wdf`](../a/allpass2wdf.md) · [`ca2tf`](../c-1/ca2tf.md) · [`cl2tf`](../c-2/cl2tf.md) · [`iirpowcomp`](../i-2/iirpowcomp.md) · [`tf2ca`](../t/tf2ca.md) · [`tf2cl`](../t/tf2cl.md)
<!-- END GENERATED -->

Wave digital filter coefficients to allpass coefficients.

## Details

- `wdf2allpass(w)` turns the reflection coefficients of `allpass2wdf` back into the allpass denominator coefficients (MATLAB `wdf2allpass`).

## Examples

### Basic Examples

```ts
wdf2allpass([0.25, 0.4]); // => [0.5, 0.25]
```

## See Also

[`allpass2wdf`](../a/allpass2wdf.md) is the forward map.
