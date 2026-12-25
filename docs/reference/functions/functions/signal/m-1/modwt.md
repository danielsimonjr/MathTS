# modwt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-scale/maximal-overlap.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-scale/maximal-overlap.ts)

**Surfaces:** functions export

**Usage**

```ts
modwt(x: SignalInput, wavelet: OrthogonalWavelet = 'sym4', opts?: ModwtOptions): number[][]
```

**See Also:** [`modwpt`](modwpt.md)
<!-- END GENERATED -->

Maximal overlap discrete wavelet transform.

## Details

- `modwt(x, wavelet?, opts?)` runs an undecimated wavelet transform (MATLAB `modwt`): every level keeps one coefficient per sample for a signal of any length, and a shift of the signal shifts its coefficients.
- The wavelet is an orthogonal one (`'sym4'` by default), and the result is one row per level with the coefficients of the last level last (Percival and Walden, chapter 5); the row energies add up to that of the signal.
- Options include `level` and `fullTree` (Wolfram's default is different).

## Examples

### Basic Examples

```ts
modwt([0, 1, 0, -1, 0, 1, 0, -1], 'haar', { level: 1 })[0].length; // => 8
modwt([0, 1, 0, -1, 0, 1, 0, -1], 'haar', { level: 1 })[0][0]; // => 0.5
```

## See Also

[`modwpt`](modwpt.md) splits the details too, and [`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) is the decimated form.
