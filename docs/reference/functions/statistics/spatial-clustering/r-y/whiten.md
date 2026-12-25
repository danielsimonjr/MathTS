# whiten

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-clustering/vq-partition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-clustering/vq-partition.ts)

**Surfaces:** functions export

**Usage**

```ts
whiten(n: number, opts?: WhitenNoiseOptions): number[]
whiten(obs: readonly (readonly number[])[], checkFinite?: boolean): number[][]
```

**See Also:** [`fitgmdist`](../a-h/fitgmdist.md) · [`kmeans2`](../i-p/kmeans2.md) · [`kmedoids`](../i-p/kmedoids.md) · [`pyVq`](../i-p/pyVq.md) · [`vq`](vq.md)
<!-- END GENERATED -->

Scales observation columns by their standard deviation, or generates uniform white noise.

## Details

- `whiten(n, opts?)` (Mathcad parity) returns a length-`n` uniform white-noise vector in `[opts.min, opts.max]` (`[-1, 1]` default), driven by the deterministic integer `opts.seed`.
- `whiten(obs, checkFinite?)` (SciPy parity) divides every feature column of the `n x d` matrix `obs` by its population standard deviation (`ddof = 0`); zero-variance columns pass through unchanged and `checkFinite` (default `true`) rejects non-finite entries.

## Examples

### Basic Examples

```ts
whiten(4, { seed: 7, min: 0, max: 2 });
// => [0.023409506306052208, 0.12391651514917612, 1.95381526555866, 1.3980574114248157]
whiten([
  [1, 10],
  [3, 14],
  [5, 18],
]);
// => [[0.6123724356957945, 3.0618621784789726], [1.8371173070873836, 4.286607049870562], [3.0618621784789726, 5.5113519212621505]]
```

## See Also

[`pdist`](../i-p/pdist.md) takes whitened data directly.
