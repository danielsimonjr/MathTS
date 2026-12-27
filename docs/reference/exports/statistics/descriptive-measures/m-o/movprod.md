# movprod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movprod(x: Vec | VectorMatrix, k: MovWindowSpec, opts?: MovNanFlag | MovWindowOptions): number[]
```

**See Also:** [`movfun`](movfun.md) · [`movmad`](movmad.md) · [`movmax`](movmax.md) · [`movmean`](movmean.md) · [`movmedian`](movmedian.md) · [`movmin`](movmin.md) · [`movstd`](movstd.md) · [`movsum`](movsum.md)
<!-- END GENERATED -->

Moving product over a sliding window of a vector (`movprod` parity).

## Details

- Shares the window, endpoint, and NaN options of [`movmean`](movmean.md); defaults are `'shrink'` endpoints and `'includenan'`.
- An all-NaN window under `'omitnan'` evaluates to 1.

## Examples

### Basic Examples

```ts
movprod([1, 2, 3, 4], 3); // => [2, 6, 24, 12]
```

## See Also

[`movsum`](movsum.md).
