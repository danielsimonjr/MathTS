# kendallPExact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/kendall-exact.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/kendall-exact.ts)

**Surfaces:** package root

**Usage**

```ts
kendallPExact(n: number, c: number): number
```

**See Also:** [`kendallShouldUseExact`](kendallShouldUseExact.md)
<!-- END GENERATED -->

Exact two-sided p-value for Kendall's τ with no ties, the SciPy `_kendall_p_exact` enumeration (Maurice G. Kendall, 1970).

## Details

- `c` is the concordant pair count, folded into the smaller of `c` and `tot − c` (`tot = n(n−1)/2`) with any fractional part dropped — the two-sided statistic depends on the count only through this minimum (SciPy's `tot − dis` reduction).
- Returns `2 / n!` at `cAdj = 0`, `2 / (n − 1)!` at `cAdj = 1`, `1` when `4 cAdj` equals `n(n−1)`, and the enumeration result of the dynamic program otherwise; for `n ≥ 171` the recursion runs in the scaled form so the factorials never overflow.
- The result is clamped into `[0, 1]`. `n ≤ 0` throws `kendallPExact: n (…) must be positive` and an impossible `c` throws `kendallPExact: invalid c (…) for n=…`.
- Ties are not modeled: the caller (the `kendalltau` p-value of the descriptive measures) uses the exact branch only when [`kendallShouldUseExact`](kendallShouldUseExact.md) says the sample is tie-free enough, and otherwise approximates.

## Examples

### Basic Examples

```ts
kendallPExact(10, 20); // => 0.7274895282186948
kendallPExact(10, 0); // => 5.511463844797178e-7
kendallPExact(2, 0); // => 1
kendallPExact(1, 0); // => 1
```

## See Also

[`kendallShouldUseExact`](kendallShouldUseExact.md) decides whether the exact branch runs, and [`_kendallTauCore`](../_-c/_kendallTauCore.md) produces the concordant count it reads.
