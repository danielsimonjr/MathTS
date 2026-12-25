# AsymptoticExpectation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/asymptotic-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/asymptotic-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticExpectation(f: SymInput, variable: string, distribution: AsymptoticDistribution, parameter: string, to: SymInput = 'Infinity', options?: AsymptoticOptions): string
```

**See Also:** [`AsymptoticIntegrate`](AsymptoticIntegrate.md) · [`AsymptoticProbability`](AsymptoticProbability.md) · [`DiscreteAsymptotic`](../d-1/DiscreteAsymptotic.md)
<!-- END GENERATED -->

Asymptotic expansion of the expectation of a function of a random variable.

## Details

- `AsymptoticExpectation(f, variable, distribution, parameter, to?, options?)` expands the expectation for `parameter -> to` (default `'Infinity'`), largest term first.
- `distribution` is `[name, ...parameters]` in the Wolfram order: `'Normal'`, `'Exponential'`, `'Gamma'`, `'Beta'`, `'Uniform'`, `'ChiSquare'`, `'StudentT'`, `'Cauchy'`, `'Laplace'`, `'Weibull'`, `'Pareto'`, `'LogNormal'`, `'Poisson'`, `'Binomial'`, `'Geometric'`.
- `options.terms` gives the number of terms (1 to 20, default 1); `options.direction` applies at a finite point and defaults to `'FromAbove'`.
- Free parameters count as positive.
- Throws a RangeError when the expectation does not exist or no rule gives an expansion.

## Examples

### Basic Examples

```ts
AsymptoticExpectation('x^4', 'x', ['Poisson', 'm'], 'm', 'Infinity', { terms: 2 }); // => 'm^4 + 6 * m^3'
AsymptoticExpectation('1/(1 + x)', 'x', ['Exponential', 'r'], 'r', 'Infinity', { terms: 2 }); // => '1 - 1 / r'
```

### See Also

[`AsymptoticProbability`](../a-1/AsymptoticProbability.md) expands the probability of an event, and [`AsymptoticIntegrate`](../a-1/AsymptoticIntegrate.md) expands an integral over a parameter.
