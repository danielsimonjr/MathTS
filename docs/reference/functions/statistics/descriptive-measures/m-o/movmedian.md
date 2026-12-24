# movmedian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movmedian(x: Vec | VectorMatrix, k: MovWindowSpec, opts?: MovNanFlag | MovWindowOptions): number[]
```

**See Also:** [`movfun`](movfun.md) · [`movmad`](movmad.md) · [`movmax`](movmax.md) · [`movmean`](movmean.md) · [`movmin`](movmin.md) · [`movprod`](movprod.md) · [`movstd`](movstd.md) · [`movsum`](movsum.md)
<!-- END GENERATED -->

Moving median over a sliding window of a vector (`movmedian` parity).

## Details

- Shares the window, endpoint, and NaN options of [`movmean`](movmean.md); defaults are `'shrink'` endpoints and `'includenan'`.

## Examples

### Basic Examples

```ts
movmedian([1, 5, 2, 8], 3); // => [3, 2, 5, 5]
```

## See Also

[`movmad`](movmad.md) measures spread about the same per-window median.
