# legendrePolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/legendre-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/legendre-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
legendrePolynomial(n: number, options: LegendrePolynomialOptions = {}): Poly1d
```

**See Also:** [`legendrePAll`](legendrePAll.md) · [`lqmn`](lqmn.md) · [`lqn`](lqn.md)
<!-- END GENERATED -->

Legendre polynomial `P_n` as a `Poly1d`.

## Details

- Power-basis `Poly1d`, coefficients in descending order; `P_3(x) = (2.5 x^3 - 1.5 x)` from the exact rational coefficients.

## Examples

### Basic Examples

```ts
legendrePolynomial(3).coeffs; // => [2.5, 0, -1.5, 0]
```

## See Also

[`legendrePAll`](legendrePAll.md).
