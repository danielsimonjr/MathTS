# movvar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movvar(x: Vec | VectorMatrix, k: MovWindowSpec, wOrOpts?: 0 | 1 | MovNanFlag | MovStdOptions, opts?: MovNanFlag | MovStdOptions): number[]
```

**See Also:** [`movfun`](movfun.md) · [`movmad`](movmad.md) · [`movmax`](movmax.md) · [`movmean`](movmean.md) · [`movmedian`](movmedian.md) · [`movmin`](movmin.md) · [`movprod`](movprod.md) · [`movstd`](movstd.md)
<!-- END GENERATED -->

Moving variance over a sliding window of a vector (`movvar` parity).

## Details

- `{ weight: 1 }` divides by `n` (population) and `{ weight: 0 }` (default) by `n − 1` (sample).
- Shares the window, endpoint, and NaN options of [`movmean`](movmean.md).

## Examples

### Basic Examples

```ts
movvar([1, 2, 3, 4], 3); // => [0.5, 1, 1, 0.5]
```

## See Also

[`movstd`](movstd.md) is the square root, and [`tvar`](../t-v/tvar.md) the static form.
