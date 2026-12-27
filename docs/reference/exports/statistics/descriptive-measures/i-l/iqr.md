# iqr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
iqr(x: Vec | VectorMatrix, opts?: IqrOptions): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`kendallTau`](kendallTau.md) · [`ptp`](../p-r/ptp.md) · [`sem`](../s/sem.md)
<!-- END GENERATED -->

Interquartile range of a sample (`scipy.stats.iqr` parity): the `rng` quantile difference, optionally scaled.

## Details

- The default range is `[25, 75]`; `rng` must be a `[lo, hi]` pair in `[0, 100]` with `lo <= hi`.
- `scale` divides the range: `'raw'` (divisor 1, default), `'normal'` divides by `2·Φ⁻¹(0.75) ≈ 1.3489795003921634`, or a positive finite number.
- `method` (SciPy alias `interpolation`) is a NumPy quantile method name; the default is `'linear'`. Two spellings that disagree throw.
- `nanPolicy` (SciPy alias `nan_policy`) is `'propagate'` (default), `'omit'`, or `'raise'`; `skipNaN` is the NumPy spelling of `'omit'`.
- An unknown option, a bad `rng` shape, or a bad `scale` type throws.

## Examples

### Basic Examples

```ts
iqr([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); // => 4.5
iqr([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], { scale: 'normal' }); // => 3.3358549916376043
```

### Scope

```ts
iqr([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], { rng: [10, 90] }); // => 7.2
```

### Possible Issues

- An unknown option name throws a `TypeError`.

## See Also

[`quantileSeq`](../../api-bindings/b-s/quantileSeq.md), [`describe`](../d-h/describe.md), and [`std`](../../../arithmetic/arith-dispatch/m-s/std.md).
