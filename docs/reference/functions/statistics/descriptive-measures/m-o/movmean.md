# movmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movmean(x: Vec | VectorMatrix, k: MovWindowSpec, opts?: MovNanFlag | MovWindowOptions): number[]
```

**See Also:** [`movfun`](movfun.md) · [`movmad`](movmad.md) · [`movmax`](movmax.md) · [`movmedian`](movmedian.md) · [`movmin`](movmin.md) · [`movprod`](movprod.md) · [`movstd`](movstd.md) · [`movsum`](movsum.md)
<!-- END GENERATED -->

Moving mean over a sliding window of a vector (`movmean` parity).

## Details

- Computed in linear time with a running sum.
- `k` is a positive scalar width (split evenly backward/forward) or a `[kb, kf]` backward/forward pair.
- `{ endpoints }` is `'shrink'` (default), `'discard'` (drop short windows from the output), `'fill'` (NaN), or a numeric pad constant.
- `{ nanFlag }` is `'includenan'` (default) or `'omitnan'`; `skipNaN`/`skipna` mean the same as `'omitnan'`. `{ samplePoints }` sizes windows over non-uniform points instead of positions.

## Examples

### Basic Examples

```ts
movmean([1, 2, 3, 4], 3); // => [1.5, 2, 3, 3.5]
movsum([1, 2, 3, 4], 3, { endpoints: 'discard' }); // => [6, 9]
```

### Scope

```ts
movsum([1, 2, 3, 4], 3, { endpoints: 100 }); // => [103, 6, 9, 107]
```

## See Also

[`movsum`](movsum.md) sums instead of averaging.
