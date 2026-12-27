# movmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movmax(x: Vec | VectorMatrix, k: MovWindowSpec, opts?: MovNanFlag | MovWindowOptions): number[]
```

**See Also:** [`movfun`](movfun.md) · [`movmad`](movmad.md) · [`movmean`](movmean.md) · [`movmedian`](movmedian.md) · [`movmin`](movmin.md) · [`movprod`](movprod.md) · [`movstd`](movstd.md) · [`movsum`](movsum.md)
<!-- END GENERATED -->

Moving maximum over a sliding window of a vector (`movmax` parity).

## Details

- Computed in linear time with a monotonic deque.
- Shares the window, endpoint, and NaN options of [`movmean`](movmean.md).

## Examples

### Basic Examples

```ts
movmax([1, 5, 2, 8], 3); // => [5, 5, 8, 8]
```

## See Also

[`movmin`](movmin.md) and [`movfun`](movfun.md).
