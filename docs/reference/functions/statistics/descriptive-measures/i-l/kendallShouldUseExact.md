# kendallShouldUseExact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/kendall-exact.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/kendall-exact.ts)

**Surfaces:** package root

**Usage**

```ts
kendallShouldUseExact(n: number, discordant: number): boolean
```

**See Also:** [`kendallPExact`](kendallPExact.md)
<!-- END GENERATED -->

Decides whether the exact Kendall τ p-value branch applies — the SciPy `method='auto'` rule for τ_b without ties.

## Details

- Returns `true` exactly when `n <= 33` (small samples enumerate cheaply) or `min(discordant, concordant) <= 1` with `concordant = n(n−1)/2 − discordant` (a nearly monotone sample is easy to score exactly), SciPy's `_kendall_p_exact` dispatch.
- The negative result sends the caller to the approximation branch of the `kendalltau` p-value.
- A tiny `n` (1 or 2) inside [`kendallPExact`](kendallPExact.md) returns 1 regardless, so this gate alone never sends a useless enumeration.

## Examples

### Basic Examples

```ts
kendallShouldUseExact(30, 100); // => true
kendallShouldUseExact(40, 100); // => false
kendallShouldUseExact(40, 1); // => true
```

## See Also

[`kendallPExact`](kendallPExact.md) performs the enumeration this admits, and [`_kendallTauCore`](../_-c/_kendallTauCore.md) produces the pair counts the decision reads.
