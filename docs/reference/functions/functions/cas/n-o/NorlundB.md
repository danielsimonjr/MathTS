# NorlundB

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/dirichlet-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/dirichlet-series.ts)

**Surfaces:** functions export

**Usage**

```ts
NorlundB(n: number, a: number, x?: number): number
NorlundB(n: number, a: number | string, x?: number | string): string
NorlundB(n: number, a: number | string, x: number | string = 0): number | string
```

**See Also:** [`DirichletConvolve`](../d-1/DirichletConvolve.md) · [`DirichletTransform`](../d-1/DirichletTransform.md)
<!-- END GENERATED -->

The generalized Bernoulli polynomial of Norlund.

## Details

- `NorlundB(n, a, x?)` returns `n!` times the coefficient of `t^n` in `(t/(exp(t) - 1))^a*exp(x*t)`.
- `n` is a non-negative integer; `a` is a number, or text for a polynomial in a symbol; `x` defaults to 0.
- A number comes back for numbers in `a` and `x`, text for a polynomial otherwise.

## Examples

### Basic Examples

```ts
NorlundB(2, 1); // => 0.16666666666666666
NorlundB(2, 'a'); // => 'a^2/4 - a/12'
```

### Properties and Relations

`NorlundB(2n, 1)` are the classical Bernoulli numbers, and `NorlundB(n+1, n+1)` are the Bernoulli polynomials of degree n at 1.

## See Also

[`DirichletTransform`](../d-1/DirichletTransform.md), [`ExponentialGeneratingFunction`](../e/ExponentialGeneratingFunction.md), [`GeneratingFunction`](../g-h/GeneratingFunction.md).
