# convmtx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/conv-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/conv-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
convmtx(h: unknown, n: number): number[][]
```

**See Also:** [`cconv`](../c-1/cconv.md) · [`convn`](convn.md) · [`corrmtx`](corrmtx.md) · [`fftconvolve`](../f-1/fftconvolve.md) · [`fftfilt`](../f-1/fftfilt.md) · [`filter2`](../f-1/filter2.md) · [`oaconvolve`](../n-o/oaconvolve.md) · [`xcorr2`](../w-y/xcorr2.md)
<!-- END GENERATED -->

Toeplitz convolution matrix of an impulse response.

## Details

- `convmtx(h, n)` builds the `(h.length + n - 1) x n` Toeplitz matrix `M` such that `M * x` equals `conv(h, x)` for a length-`n` signal `x`, matching MATLAB `convmtx`.

## Examples

### Basic Examples

```ts
convmtx([1, 2], 3); // => [[1, 0, 0], [2, 1, 0], [0, 2, 1], [0, 0, 2]]
```

### Applications

Apply a first-difference filter by multiplying the convolution matrix by a column of three samples. The last entry reflects the return to zero beyond the signal.

```ts
const data = [2, 5, 9];
const matrix = convmtx([1, -1], data.length);
matrix.map((row) => row.reduce((sum, c, i) => sum + c * data[i], 0)); // => [2, 3, 4, -9]
```

## See Also

[`corrmtx`](corrmtx.md) builds the data matrix of spectral estimation.
