# sosfiltfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/signal-filter-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/signal-filter-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: Vec, opts?: SosFiltfiltOptions): number[]
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: number[][], opts?: SosFiltfiltOptions): number[][]
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: number[][][], opts?: SosFiltfiltOptions): number[][][]
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: VectorMatrix, opts?: SosFiltfiltOptions): OutputMatrix
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: unknown, opts?: SosFiltfiltOptions): unknown
```

**See Also:** [`decimate`](../d-1/decimate.md) · [`filtfilt`](../f-1/filtfilt.md) · [`hilbert`](../g-h/hilbert.md) · [`lfilterZi`](../l/lfilterZi.md)
<!-- END GENERATED -->

Zero-phase filter with second-order sections.

## Details

- `sosfiltfilt(sos, x, padtype?, padlen?)` runs the SOS cascade forward and backward, matching `scipy.signal.sosfiltfilt`.
- The pad options are those of `filtfilt`, and the signal must be longer than the padding.

## Examples

### Basic Examples

```ts
sosfiltfilt([[1, 1, 0, 1, -0.5, 0]], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).length; // => 10
```

## See Also

[`filtfilt`](../f-1/filtfilt.md) is the transfer-function form.
