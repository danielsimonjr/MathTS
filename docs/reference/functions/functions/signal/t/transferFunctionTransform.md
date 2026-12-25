# transferFunctionTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
transferFunctionTransform(tf: RationalTransferFunction, transform: TransferTransformType, params?: TransferTransformParams): RationalTransferFunction
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md)
<!-- END GENERATED -->

Transform a rational transfer function.

## Details

- `transferFunctionTransform(tf, transform, ...parameters)` changes the analog filter `H(s) = B(s) / A(s)` with the named transform: `'lowpass'` (`s → s / wo`), `'highpass'` (`s → wo / s`), `'bandpass'` and `'bandstop'` (`wo`, `bw`), or `'bilinear'` (`fs`, `fp?`), matching the SciPy `lp2*` and Wolfram `TransferFunctionTransform` forms.

## Examples

### Basic Examples

```ts
transferFunctionTransform({ b: [1], a: [1, 1] }, 'lowpass', 2).b; // => [1]
```

## See Also

[`lp2lp`](../l/lp2lp.md) and its siblings are the per-band forms of the same algebra.
