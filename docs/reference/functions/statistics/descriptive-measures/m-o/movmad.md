# movmad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movmad(x: Vec | VectorMatrix, k: MovWindowSpec, opts?: MovNanFlag | MovWindowOptions): number[]
```

**See Also:** [`movfun`](movfun.md) · [`movmax`](movmax.md) · [`movmean`](movmean.md) · [`movmedian`](movmedian.md) · [`movmin`](movmin.md) · [`movprod`](movprod.md) · [`movstd`](movstd.md) · [`movsum`](movsum.md)
<!-- END GENERATED -->

Moving median absolute deviation over a sliding window (`movmad` parity).

## Details

- Computes `median(|xⱼ − median(window)|)` per window.
- Shares the window, endpoint, and NaN options of [`movmean`](movmean.md); defaults are `'shrink'` endpoints and `'includenan'`.

## Examples

### Basic Examples

```ts
movmad([1, 5, 2, 8], 3); // => [2, 1, 3, 3]
```

## See Also

[`movmedian`](movmedian.md) and [`movstd`](movstd.md) are the neighboring dispersion windows.
