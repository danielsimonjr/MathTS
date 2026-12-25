# D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/derivative-operator.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/derivative-operator.ts)

**Surfaces:** functions export

**Usage**

```ts
D(f: DerivativeResult | number, ...args: ReadonlyArray<DerivativeSpec | DerivativeOptions>): DerivativeResult
```

<!-- END GENERATED -->

Partial derivatives of an expression, including gradients and Hessians.

## Details

- `D(f, 'x')` differentiates once, `D(f, ['x', n])` `n` times, `D(f, 'x', 'y')` first by `x` then by `y`, and `D(f, [['x', 'y']])` gives the gradient, a nested list for a nested list of expressions.
- The last argument can be options; `nonConstants: ['y']` treats the symbols in the list as parameters that the differentiation does not touch.
- Knows the derivatives of the elementary functions and of `erf`, `erfc`, `erfi`, `gamma`, `lgamma`, `digamma`, `polygamma`, Bessel and Airy functions, `lambertW` and the exponential integrals.
- Throws a RangeError for a function without a derivative rule.

## Examples

### Basic Examples

```ts
D('erf(x)', 'x'); // => '2*exp(-x^2)/sqrt(pi)'
D('x^5', ['x', 3]); // => '60*x^2'
D('x^2*y', [['x', 'y']]); // => ['2*x*y', 'x^2']
D('x*y', 'x', { nonConstants: ['y'] }); // => 'diff(y, x)*x + y'
```

## See Also

[`Dt`](Dt.md), [`casDerivative`](../c-1/casDerivative.md), [`directionalDerivative`](../d-2/directionalDerivative.md), [`hessian`](../g-h/hessian.md), [`jacobian`](../j-l/jacobian.md).
