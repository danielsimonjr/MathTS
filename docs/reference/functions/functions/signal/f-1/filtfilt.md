# filtfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/signal-filter-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/signal-filter-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
filtfilt(b: FilterInput, a: FilterInput, x: Vec, opts?: PadlenOptions): number[]
filtfilt(b: FilterInput, a: FilterInput, x: VectorMatrix, opts?: PadlenOptions): OutputMatrix
filtfilt(b: FilterInput, a: FilterInput, x: number[][], opts?: PadlenOptions): number[][]
filtfilt(b: FilterInput, a: FilterInput, x: number[][][], opts?: PadlenOptions): number[][][]
```

**See Also:** [`decimate`](../d-1/decimate.md) · [`hilbert`](../g-h/hilbert.md) · [`lfilterZi`](../l/lfilterZi.md) · [`sosfiltfilt`](../s-2/sosfiltfilt.md)
<!-- END GENERATED -->

Zero-phase forward-backward filter.

## Details

- `filtfilt(b, a, x, opts?)` runs `lfilter` forward and backward, squaring the magnitude response and cancelling the phase, matching `scipy.signal.filtfilt` and MATLAB `filtfilt`.
- `padtype` extends the boundaries (`'odd'`, `'even'`, `'constant'` or null; `'odd'` by default), `padlen` sets the padding (default `3 · max(len(a), len(b))`), and `method: 'gust'` takes Gustafsson's zero-phase approach.
- The signal must be longer than the padding.

## Examples

### Basic Examples

```ts
filtfilt(
  [1],
  [1, -0.5],
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]
).length; // => 24
```

## See Also

[`lfilterZi`](../l/lfilterZi.md) computes the steady state, and [`sosfiltfilt`](../s-2/sosfiltfilt.md) the sections form.
