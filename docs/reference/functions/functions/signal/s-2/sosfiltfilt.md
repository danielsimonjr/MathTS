# sosfiltfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/signal-filter-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/signal-filter-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: Vec, opts?: SosFiltfiltOptions): number[]
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: number[][], opts?: SosFiltfiltOptions): number[][]
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: number[][][], opts?: SosFiltfiltOptions): number[][][]
sosfiltfilt(sosInput: NativeMatrixInput<readonly (readonly number[])[]>, x: VectorMatrix, opts?: SosFiltfiltOptions): OutputMatrix
```

**See Also:** [`decimate`](../d-1/decimate.md) · [`filtfilt`](../f-1/filtfilt.md) · [`hilbert`](../g-h/hilbert.md) · [`lfilterZi`](../l/lfilterZi.md)
<!-- END GENERATED -->

Zero-phase filter with second-order sections.

## Details

- `sosfiltfilt(sos, x, opts?)` runs the SOS cascade forward and backward, matching `scipy.signal.sosfiltfilt`.
- Each section is a row `[b0, b1, b2, a0, a1, a2]`. Filtering runs along the last axis unless `axis` selects another.
- Pass `padtype` and `padlen` in the options object. The signal must be longer than the padding. Use `padtype: null` to disable the default odd extension.

## Examples

### Basic Examples

```ts
const sections = [[0.5, 0.5, 0, 1, 0, 0]];
sosfiltfilt(sections, [0, 0, 0, 1, 0, 0, 0]); // => [0, 0, 0.25, 0.5, 0.25, 0, 0]
```

### Options

On a short signal, disabling padding can produce an asymmetric endpoint response.

```ts
sosfiltfilt([[0.5, 0.5, 0, 1, 0, 0]], [0, 1, 0], { padtype: null }); // => [0.25, 0.5, 0.5]
```

## See Also

[`filtfilt`](../f-1/filtfilt.md) is the transfer-function form.
