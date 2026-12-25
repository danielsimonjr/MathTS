# sos2zp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
sos2zp(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, g = 1): ZpkFilter
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Second-order sections to zero-pole-gain.

## Details

- `sos2zp(sos, g?)` factors every biquad into its two roots without expanding a high-order polynomial, and returns `{ z, p, k }` (MATLAB `sos2zp`).

## Examples

### Basic Examples

```ts
const f = sos2zp([[1, 1, 0, 1, -0.5, 0]]);
f.p[0].re; // => 0.5
```

## See Also

[`tf2sos`](../t/tf2sos.md) is the forward direction from a transfer function.
