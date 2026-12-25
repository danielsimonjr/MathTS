# allpass2wdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/frequency-transforms/coupled-allpass.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/frequency-transforms/coupled-allpass.ts)

**Surfaces:** functions export

**Usage**

```ts
allpass2wdf(a: readonly number[]): number[]
allpass2wdf(a: Sections): number[][]
allpass2wdf(a: readonly number[] | Sections): number[] | number[][]
```

**See Also:** [`ca2tf`](../c-1/ca2tf.md) · [`cl2tf`](../c-2/cl2tf.md) · [`iirpowcomp`](../i-2/iirpowcomp.md) · [`tf2ca`](../t/tf2ca.md) · [`tf2cl`](../t/tf2cl.md) · [`wdf2allpass`](../w-y/wdf2allpass.md)
<!-- END GENERATED -->

Allpass coefficients to wave digital filter coefficients.

## Details

- `allpass2wdf(a)` turns each allpass section's denominator coefficients (without the leading 1) into reflection coefficients, highest order first (MATLAB `allpass2wdf`).
- `[a1]` gives `[a1]`, and `[a1, a2]` gives `[a2, a1 / (1 + a2)]`; a stable section keeps all of them below 1 in magnitude.

## Examples

### Basic Examples

```ts
allpass2wdf([0.5, 0.25]); // => [0.25, 0.4]
```

## See Also

[`wdf2allpass`](../w-y/wdf2allpass.md) is the inverse map.
