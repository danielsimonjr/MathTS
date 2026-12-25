# freqz_sos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
freqz_sos(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, worN?: number | RealVec, optsOrWhole?: DigitalResponseOptions | boolean | 'whole' | 'half', fsArg?: number): SystemFreqResponse
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](freqs.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md) · [`islinphase`](../i-3/islinphase.md)
<!-- END GENERATED -->

Frequency response of second-order sections.

## Details

- `freqz_sos(sos, worN?, whole?, fs?)` evaluates the response of each section in turn and returns `{ h, w }`, matching `scipy.signal.freqz_sos`.
- `sosfreqz` is the legacy alias of the same function.

## Examples

### Basic Examples

```ts
const f = freqz_sos([[1, 1, 0, 1, -0.5, 0]], 4);
f.h[0].re; // => 4
```

## See Also

[`tf2sos`](../t/tf2sos.md) builds the sections.
