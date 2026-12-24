# movfun

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moving-window.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moving-window.ts)

**Surfaces:** functions export

**Usage**

```ts
movfun(x: Vec | VectorMatrix, k: MovWindowSpec, fn: (window: number[]) => number, opts?: MovNanFlag | MovWindowOptions): number[]
```

**See Also:** [`movmad`](movmad.md) · [`movmax`](movmax.md) · [`movmean`](movmean.md) · [`movmedian`](movmedian.md) · [`movmin`](movmin.md) · [`movprod`](movprod.md) · [`movstd`](movstd.md) · [`movsum`](movsum.md)
<!-- END GENERATED -->

Apply a custom reduction over every sliding window of a vector (`movfun` parity).

## Details

- `fn` receives each window's element slice and returns a scalar.
- `k` is a positive scalar width (split evenly backward/forward) or a `[kb, kf]` backward/forward pair.
- Options are a `nanFlag` string or `{ endpoints, nanFlag, skipNaN, samplePoints }`: `'shrink'` (default) shrinks edge windows, `'discard'` drops them from the output, `'fill'` produces NaN, and a number pads the window with that constant.
- `'omitnan'` skips NaN entries; `'includenan'` (default) makes a window with NaN evaluate to NaN.

## Examples

### Basic Examples

```ts
movfun([1, 2, 3, 4], 2, (w) => w.length); // => [1, 2, 2, 2]
```

## See Also

[`movsum`](movsum.md) and the other moving reductions are the built-in special cases.
