# AsymptoticProbability

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/asymptotic-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/asymptotic-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticProbability(event: string, variable: string, distribution: AsymptoticDistribution, parameter: string, to: SymInput = 'Infinity', options?: AsymptoticOptions): string
```

**See Also:** [`AsymptoticExpectation`](AsymptoticExpectation.md) · [`AsymptoticIntegrate`](AsymptoticIntegrate.md) · [`DiscreteAsymptotic`](../d-1/DiscreteAsymptotic.md)
<!-- END GENERATED -->

Asymptotic expansion of the probability of an event.

## Details

- `AsymptoticProbability(event, variable, distribution, parameter, to?, options?)` expands the probability for `parameter -> to` (default `'Infinity'`), largest term first.
- `event` holds inequalities for the random variable joined by `and`, such as `'x > a'` or `'x > a and x < 2*a'`; for a discrete distribution also `'x == k'`.
- `distribution` and `options` are as for [`AsymptoticExpectation`](../a-1/AsymptoticExpectation.md).
- Throws a RangeError when the event has another form or no rule gives an expansion.

## Examples

### Basic Examples

```ts
AsymptoticProbability('x > a', 'x', ['Normal', 0, 1], 'a'); // => 'sqrt(2) * exp(-a^2 / 2) / (2 * sqrt(pi) * a)'
```

### See Also

[`AsymptoticExpectation`](../a-1/AsymptoticExpectation.md) expands expectations, and [`AsymptoticIntegrate`](../a-1/AsymptoticIntegrate.md) expands integrals.
