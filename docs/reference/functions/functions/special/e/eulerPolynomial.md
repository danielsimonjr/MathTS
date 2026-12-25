# eulerPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/bernoulli-euler-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/bernoulli-euler-polynomials.ts)

**Surfaces:** functions export

**Usage**

```ts
eulerPolynomial(n: number, x: number): number
```

**See Also:** [`bernoulliPolynomial`](../b/bernoulliPolynomial.md)
<!-- END GENERATED -->

Euler polynomial `E_n(x)`.

## Details

- Computed through the Bernoulli relation `E_n(x) = 2/(n+1) (B_{n+1}(x) - 2^(n+1) B_{n+1}(x/2))`, with the same stable evaluation as `bernoulliPolynomial`. `n` above 10000 gives `NaN`.

## Examples

### Basic Examples

```ts
eulerPolynomial(2, 0.5); // => -0.25
eulerPolynomial(1, 0); // => -0.5
```

## See Also

[`bernoulliPolynomial`](../b/bernoulliPolynomial.md).
