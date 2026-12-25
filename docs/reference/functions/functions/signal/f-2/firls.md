# firls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-smoothing.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
firls(numtaps: number, bands: readonly number[], desired: readonly number[], weight?: readonly number[], fs?: number): number[]
firls(n: number, bands: VectorMatrix, desired: readonly number[] | VectorMatrix, weight?: readonly number[] | VectorMatrix, fs?: number): OutputMatrix
firls(n: number, bands: readonly number[], desired: VectorMatrix, weight?: readonly number[] | VectorMatrix, fs?: number): OutputMatrix
firls(n: number, bands: readonly number[] | VectorMatrix, desired: readonly number[] | VectorMatrix, weight?: readonly number[] | VectorMatrix, fs?: number): number[] | OutputMatrix
```

**See Also:** [`deconvolve`](../d-1/deconvolve.md) · [`firwinBandpass`](firwinBandpass.md) · [`remez`](../r-1/remez.md) · [`savgol`](../s-1/savgol.md) · [`wiener`](../w-y/wiener.md)
<!-- END GENERATED -->

Least-squares linear-phase FIR design.

## Details

- `firls(numtaps, bands, desired, weight?, fs?)` minimizes the weighted squared integral of the error over the bands (SciPy `firls`), with the bands as `lo, hi` edge pairs and one desired value per edge.
- `{ type: 'differentiator' | 'hilbert' }` designs the antisymmetric types.

## Examples

### Basic Examples

```ts
firls(9, [0, 0.4, 0.5, 1], [1, 1, 0, 0]).length; // => 9
```

## See Also

[`remez`](../r-1/remez.md) trades the least-squares fit for equiripple.
