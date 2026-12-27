# movsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movsum(x: Vec | VectorMatrix, k: MovWindowSpec, opts?: MovNanFlag | MovWindowOptions): number[]
```

**See Also:** [`movfun`](movfun.md) · [`movmad`](movmad.md) · [`movmax`](movmax.md) · [`movmean`](movmean.md) · [`movmedian`](movmedian.md) · [`movmin`](movmin.md) · [`movprod`](movprod.md) · [`movstd`](movstd.md)
<!-- END GENERATED -->

Moving sum over a sliding window of a vector (`movsum` parity).

## Details

- Computed in linear time with a running sum.
- Under `'omitnan'`, an all-NaN window evaluates to `0` (matching MATLAB).
- Shares the window, endpoint, and NaN options of [`movmean`](movmean.md).

## Examples

### Basic Examples

```ts
movsum([1, 2, 3, 4], 3); // => [3, 6, 9, 7]
movsum([1, 2, NaN, 4], 3, 'omitnan'); // => [3, 3, 6, 4]
```

## See Also

[`movmean`](movmean.md) averages the same windows.
