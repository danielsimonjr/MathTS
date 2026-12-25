# corrmtx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
corrmtx(x: unknown, m: number, method: CorrmtxMethod = 'autocorrelation'): number[][]
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convmtx`](convmtx.md) · [`convn`](convn.md) · [`fftconvolve`](../f-1/fftconvolve.md) · [`fftfilt`](../f-1/fftfilt.md) · [`filter2`](../f-1/filter2.md) · [`oaconvolve`](../n-o/oaconvolve.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

Data matrix for autocorrelation spectral estimation.

## Details

- `corrmtx(x, m, method?)` builds the data matrix `X` whose Gram matrix `X^T X` estimates the autocorrelation of order `m`, matching MATLAB `corrmtx`.
- The method is `'autocorrelation'` (default), `'prewindowed'`, `'postwindowed'`, `'covariance'` or `'modified'`; the covariance estimate scales by `1 / (N - m)`, or `1 / (2 (N - m))` for `'modified'`.

## Examples

### Basic Examples

```ts
corrmtx([1, 2, 3, 4], 1).length; // => 5
```

## See Also

[`pcov`](../p-1/pcov.md) and [`pmcov`](../p-1/pmcov.md) are consumers of the covariance and modified forms.
