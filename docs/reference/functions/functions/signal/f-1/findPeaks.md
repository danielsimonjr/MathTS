# findPeaks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/spectral-peaks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/spectral-peaks.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
findPeaks(x: ArrayLike<number>, opts: FindPeaksOptions & { properties: true; }): FindPeaksResult
findPeaks(x: ArrayLike<number>, opts?: FindPeaksOptions & { properties?: false; }): number[]
findPeaks(x: VectorMatrix, opts?: FindPeaksOptions & { properties?: false; }): OutputMatrix
```

**See Also:** [`coherence`](../c-2/coherence.md) · [`csd`](../c-2/csd.md) · [`istft`](../i-3/istft.md) · [`peakWidths`](../p-1/peakWidths.md) · [`stft`](../s-2/stft.md)
<!-- END GENERATED -->

Local-maxima peak indices under SciPy conditions.

## Details

- `findPeaks(x, opts?)` finds the strict peaks and flat plateaus (reported at their middle sample) and keeps those that meet the conditions in the order of SciPy: `plateauSize`, `height`, `threshold`, `distance`, `prominence`, `width`.
- Of two equal peaks that are too close, the later one stays.
- `{ properties: true }` returns `{ peaks, properties }` with the computed peak properties of SciPy's `find_peaks`; without it the result is the array of indices.

## Examples

### Basic Examples

```ts
findPeaks([1, 3, 2, 4, 1, 0]); // => [1, 3]
```

### Scope

```ts
const p = findPeaks([1, 3, 2, 4, 1, 0], { properties: true });
p.peaks; // => [1, 3]
```

## See Also

[`peakWidths`](../p-1/peakWidths.md) and [`peakProminences`](../p-1/peakProminences.md) measure the peaks afterwards, and [`argrelmax`](../a/argrelmax.md) is the unfiltered form.
