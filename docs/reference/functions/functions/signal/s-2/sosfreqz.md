# sosfreqz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
sosfreqz(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, worN?: number | RealVec, optsOrWhole?: DigitalResponseOptions | boolean | "whole" | "half", fsArg?: number): SystemFreqResponse
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Frequency response of second-order sections (SciPy name).

## Details

- `sosfreqz(sos, worN?)` is `freqz_sos` under the `scipy.signal.sosfreqz` name; both names are one function.

## Examples

### Basic Examples

```ts
sosfreqz([[1, 1, 0, 1, -0.5, 0]], 3).h.length; // => 3
```

## See Also

[`freqz_sos`](../f-3/freqz_sos.md) is the direct name.
