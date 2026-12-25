# AsymptoticIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/asymptotic-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/asymptotic-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticIntegrate(f: SymInput, range: string | ParameterRange, parameter: string, to: SymInput = 'Infinity', options?: AsymptoticOptions): string
```

**See Also:** [`AsymptoticExpectation`](AsymptoticExpectation.md) · [`AsymptoticProbability`](AsymptoticProbability.md) · [`DiscreteAsymptotic`](../d-1/DiscreteAsymptotic.md)
<!-- END GENERATED -->

Asymptotic expansion of an integral that depends on a large parameter.

## Details

- `AsymptoticIntegrate(f, range, parameter, to?, options?)` with a range `[x, a, b]` expands the definite integral whose value depends on `parameter` going to `to` (default `'Infinity'`); with a variable name only, it expands an antiderivative for `x -> to` without the constant.
- Uses, in this order: the closed form of the integral, term-by-term integration, and Laplace's method with stationary phase for `sin` and `cos` at the points that dominate the integral. An expansion without a closed form behind it is compared with quadrature before it is returned.
- `options.terms` gives the number of terms (1 to 20, default 1); `options.direction` applies at a finite point and defaults to `'FromAbove'`.
- Free parameters count as positive.
- Throws a RangeError when the integral diverges or no rule gives an expansion.

## Examples

### Basic Examples

```ts
AsymptoticIntegrate('exp(-s*t)/(1 + t)', ['t', 0, 'Infinity'], 's', 'Infinity', { terms: 3 }); // => '1 / s - 1 / s^2 + 2 / s^3'
```

### See Also

[`AsymptoticSum`](../a-1/AsymptoticSum.md) expands sums, [`symbolicIntegral`](../s-3/symbolicIntegral.md) computes integrals exactly, and [`AsymptoticExpectation`](../a-1/AsymptoticExpectation.md) expands expectations.
