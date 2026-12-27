# filtfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/signal-filter-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/signal-filter-extra.ts)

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
- The default method requires a signal longer than `padlen`. With `method: 'gust'`, the filter solves for initial states and ignores padding.
- Both passes need the full signal. For streaming input, use a single forward pass with `lfilter` and carry the state between blocks.

## Examples

### Basic Examples

A two-point average smooths this isolated pulse. Its peak remains at the original sample after both passes.

```ts
const impulse = [0, 0, 0, 1, 0, 0, 0];
filtfilt([0.5, 0.5], [1], impulse); // => [0, 0, 0.25, 0.5, 0.25, 0, 0]
```

### Possible Issues

A three-sample input is shorter than the default padding for this filter. Turning padding off allows the calculation, but the right endpoint is sensitive to the filter state.

```ts
filtfilt([0.5, 0.5], [1], [0, 1, 0], { padlen: 0 }); // => [0.25, 0.5, 0.5]
```

## See Also

[`lfilterZi`](../l/lfilterZi.md) computes the steady state, and [`sosfiltfilt`](../s-2/sosfiltfilt.md) the sections form.
