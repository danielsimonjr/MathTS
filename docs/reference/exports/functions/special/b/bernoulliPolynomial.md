# bernoulliPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/bernoulli-euler-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/bernoulli-euler-polynomials.ts)

**Surfaces:** functions export

**Usage**

```ts
bernoulliPolynomial(n: number, x: number): number
```

**See Also:** [`eulerPolynomial`](../e/eulerPolynomial.md)
<!-- END GENERATED -->

Bernoulli polynomial `B_n(x)`.

## Details

- The textbook sum over Bernoulli numbers loses all digits from a degree of about 40; above degree 10 the value is expanded about the centre of symmetry `x = 1/2`, whose terms do not cancel on `[0, 1]`, and moved by the difference equation (DLMF 24.4.1).

## Examples

### Basic Examples

```ts
bernoulliPolynomial(2, 0.5); // => -0.08333333333333334
bernoulliPolynomial(1, 0); // => -0.5
```

## See Also

[`eulerPolynomial`](../e/eulerPolynomial.md).
