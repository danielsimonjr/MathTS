# SiegelTheta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/siegel-theta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/siegel-theta.ts)

**Surfaces:** functions export

**Usage**

```ts
SiegelTheta(omega: ThetaMatrix, s: ThetaVector): Complex
SiegelTheta(characteristics: ThetaCharacteristics, omega: ThetaMatrix, s: ThetaVector): Complex
SiegelTheta(first: ThetaMatrix | ThetaCharacteristics, second: ThetaVector | ThetaMatrix, third?: ThetaVector): Complex
```

<!-- END GENERATED -->

Siegel (Riemann) theta function of any genus.

## Details

- `sum over t in Z^p of exp(i pi t.Omega.t + 2 pi i t.s)` (Wolfram `SiegelTheta`), with `Omega` a symmetric `p x p` matrix whose imaginary part is positive definite and `s` a vector of length `p`. A characteristics form `SiegelTheta([nu1, nu2], Omega, s)` shifts the lattice by `nu1` and the phase by `nu2`.
- The sum runs over the lattice points of an ellipsoid whose complement rounds away; more than five million points throws.
- For `p = 1` this is `theta_3(pi s, exp(i pi Omega))`.

## Examples

### Basic Examples

```ts
SiegelTheta([[new Complex(0, 1)]], [0]).re; // => 1.0864348112133082
SiegelTheta([[new Complex(0, 1)]], [0]).im; // => 0
```

## See Also

[`EllipticTheta`](../e/EllipticTheta.md).
