# dtw

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/dtw.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/dtw.ts)

**Surfaces:** functions export

**Usage**

```ts
dtw(a: Vec | Channels, b: Vec | Channels, opts?: DtwOptions): DtwResult
```

<!-- END GENERATED -->

Dynamic time warping between two sequences.

## Details

- `dtw(a, b, opts?)` aligns the two signals with free steps in either axis or a diagonal pair step, and returns `{ distance, path, ix, iy }`: the accumulated cost of the optimal warping path, the index pairs from `[0, 0]` to `[n-1, m-1]`, and the two paths.
- The local cost of a pair of samples of 1-D signals is `|x - y|`; `{ dist }` replaces it.
- A multi-channel input is a matrix with one channel per row, or `{ metric }` names the cost: `'absolute'` (sum of absolute differences), `'euclidean'` (default, root of the sum of squares), `'squared'` or `'symmkl'` (symmetric Kullback-Leibler, which needs positive signals).
- `{ window }` is the half-width of the Sakoe-Chiba band in samples, widened to at least `|a.length - b.length|`; `{ maxsamp }` keeps the path within that number of samples of the straight line between its ends (MATLAB `maxsamp`).
- Of several optimal steps the diagonal one wins.

## Examples

### Basic Examples

```ts
dtw([1, 2, 3], [1, 2, 2, 3]).distance; // => 0
```

### Scope

```ts
const w = dtw([1, 2, 3], [1, 2, 2, 3]);
w.path; // => [[0, 0], [1, 1], [1, 2], [2, 3]]
```

## See Also

[`edr`](../e/edr.md) counts edits instead of summing a cost, and [`findsignal`](../f-2/findsignal.md) searches a signal inside another one.
