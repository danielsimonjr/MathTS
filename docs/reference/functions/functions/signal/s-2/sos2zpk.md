# sos2zpk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/zpk-responses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/zpk-responses.ts)

**Surfaces:** functions export

**Usage**

```ts
sos2zpk(sosInput: NativeMatrixInput<readonly (readonly number[])[]>): ZpkFilter
```

**See Also:** [`findfreqs`](../f-1/findfreqs.md) · [`freqsZpk`](../f-3/freqsZpk.md) · [`freqzZpk`](../f-3/freqzZpk.md)
<!-- END GENERATED -->

Second-order sections to zeros and poles.

## Details

- `sos2zpk(sos, g?)` factors each biquad of the SOS matrix into its roots and returns `{ z, p, k }` without expanding a high-order polynomial.

## Examples

### Basic Examples

```ts
const f = sos2zpk([[1, 1, 0, 1, -0.5, 0]]);
f.z[1].re; // => -1
f.p[1].re; // => 0.5
```

## See Also

[`sos2zp`](../s-2/sos2zp.md) is the MATLAB name of the same conversion.
