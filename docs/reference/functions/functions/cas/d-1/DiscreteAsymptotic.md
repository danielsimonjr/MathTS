# DiscreteAsymptotic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/asymptotic-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/asymptotic-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteAsymptotic(expr: SymInput, variable: string, options?: Omit<AsymptoticOptions, 'direction'>): string
```

**See Also:** [`AsymptoticExpectation`](../a-1/AsymptoticExpectation.md) · [`AsymptoticIntegrate`](../a-1/AsymptoticIntegrate.md) · [`AsymptoticProbability`](../a-1/AsymptoticProbability.md)
<!-- END GENERATED -->

The leading terms of a sequence for large n.

## Details

- `DiscreteAsymptotic(expr, n, options?)` returns the leading terms of the sequence as `n -> Infinity`, largest first; fewer than asked for when the expansion ends or the next term is a constant without a closed form.
- `options.terms` gives the number of terms (default 1).
- The expression can hold `factorial`, `binomial`, `gamma`, `harmonic`, `fibonacci`, `lucas`, `catalan`, `partitions`, `primePi` and sums `sum(f(k), k, a, n)`; a sum uses the Euler–Maclaurin formula.
- Throws a RangeError when no rule gives an expansion.

## Examples

### Basic Examples

```ts
DiscreteAsymptotic('factorial(n)', 'n'); // => 'n^(n + 1 / 2) * sqrt(2 * pi) * exp(-n)'
DiscreteAsymptotic('binomial(2*n, n)', 'n'); // => '2^(2 * n) / (sqrt(pi) * sqrt(n))'
DiscreteAsymptotic('sum(sqrt(k), k, 1, n)', 'n', { terms: 2 }); // => '2 * n^(3 / 2) / 3 + sqrt(n) / 2'
```

## See Also

[`AsymptoticSum`](../a-1/AsymptoticSum.md), [`DiscreteLimit`](DiscreteLimit.md), [`AsymptoticRSolveValue`](../a-1/AsymptoticRSolveValue.md).
