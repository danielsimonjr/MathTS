# EllipticExpPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/elliptic-curve-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/elliptic-curve-log.ts)

**Surfaces:** functions export

**Usage**

```ts
EllipticExpPrime(u: number, coefficients: readonly [number, number]): [number, number]
EllipticExpPrime(u: Scalar, coefficients: readonly [Scalar, Scalar]): [Scalar, Scalar]
EllipticExpPrime(u: Scalar, coefficients: readonly [Scalar, Scalar]): [Scalar, Scalar]
```

**See Also:** [`EllipticExp`](EllipticExp.md) · [`EllipticLog`](EllipticLog.md)
<!-- END GENERATED -->

Derivative of the elliptic exponential with respect to `u`.

## Details

- Mathematica `EllipticExpPrime[u, {a, b}]`: `[2 y, 3 x^2 + 2 a x + b]` at the point `EllipticExp(u)`.

## Examples

### Basic Examples

```ts
EllipticExpPrime(-0.5, [1, 2])[0]; // => 16.284564792588174
EllipticExpPrime(-0.5, [1, 2])[1]; // => 47.82480632698961
```

## See Also

[`EllipticExp`](EllipticExp.md).
