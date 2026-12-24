# movmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movmin(x: Vec | VectorMatrix, k: MovWindowSpec, opts?: MovNanFlag | MovWindowOptions): number[]
```

**See Also:** [`movfun`](movfun.md) · [`movmad`](movmad.md) · [`movmax`](movmax.md) · [`movmean`](movmean.md) · [`movmedian`](movmedian.md) · [`movprod`](movprod.md) · [`movstd`](movstd.md) · [`movsum`](movsum.md)
<!-- END GENERATED -->

Moving minimum over a sliding window of a vector (`movmin` parity).

## Details

- Computed in linear time with a monotonic deque.
- Shares the window, endpoint, and NaN options of [`movmean`](movmean.md).

## Examples

### Basic Examples

```ts
movmin([1, 5, 2, 8], 3); // => [1, 1, 2, 2]
```

## See Also

[`movmax`](movmax.md).
