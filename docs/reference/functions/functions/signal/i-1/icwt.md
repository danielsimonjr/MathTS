# icwt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/inverse-cwt.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/inverse-cwt.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
icwt(coeffs: number[][], scales: number[], wavelet?: string): number[]
icwt(coeffs: VectorMatrix, scales: ScientificVector, wavelet?: string): OutputMatrix
icwt(coeffs: number[][], scales: VectorMatrix, wavelet?: string): OutputMatrix
```

<!-- END GENERATED -->

Inverse continuous wavelet transform.

## Details

- `icwt(coeffs, scales, wavelet?)` returns the signal whose `cwt` at the given scales is closest to the coefficients, in the least-squares sense, weighted by the inversion formula's measure `da/a^2`.
- For the output of `cwt` this is the signal itself, as far as the scales show it: with one or two coarse scales the fast parts of a signal are lost, and the result is then the solution of smallest norm.
- `coeffs` must have one row for each scale, every row the same finite values, and every scale must be above 0; the wavelet is `'ricker'` (default) or `'morlet'`.
- Throws a `RangeError` for a wrong shape, scale, wavelet name or coefficient, and a `NumericError` when the least-squares iteration does not converge.

## Examples

### Basic Examples

```ts
icwt(cwt([1, 3, 2, 5], [0.5, 1, 2]), [0.5, 1, 2]); // => [1, 3, 2, 5]
```

## See Also

[`cwt`](../c-3/cwt.md) is the forward transform.
