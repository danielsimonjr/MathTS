# idwt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/wavelets/wavelet-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/wavelets/wavelet-transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
idwt(a: number[], b: number[], wavelet?: string): number[]
idwt(a: VectorMatrix, b: ScientificVector, wavelet?: string): OutputMatrix
idwt(a: number[], b: VectorMatrix, wavelet?: string): OutputMatrix
```

**See Also:** [`cwt`](../c-3/cwt.md) · [`wavedec`](../w-y/wavedec.md) · [`waverec`](../w-y/waverec.md)
<!-- END GENERATED -->

Inverse single-level discrete wavelet transform.

## Details

- `idwt(approx, detail, wavelet?)` rebuilds the signal of one level from the approximation (lowpass) and the detail (highpass) coefficients; the result has the length `2 * approx.length`.
- The boundary is periodization, and every wavelet of `SUPPORTED_WAVELETS` is supported: `haar`, `db1` to `db4`, `sym2` to `sym4` and `coif1` to `coif2`.
- It exactly inverts `dwt`, and errors from the filter bank are reported as `idwt: …`.
- Vectors and column/row matrices of equal length work; the result keeps the orientation of a matrix argument.

## Examples

### Basic Examples

```ts
const r = dwt([1, 2, 3, 4], 'haar');
idwt(r.approx, r.detail, 'haar'); // => [1, 2, 3, 4]
```

## See Also

[`dwt`](../../typed/d-2/dwt.md) is the forward transform, [`wavedec`](../w-y/wavedec.md) runs several levels, and [`waverec`](../w-y/waverec.md) reconstructs its bands.
