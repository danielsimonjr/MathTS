# EllipticExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/elliptic-curve-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/elliptic-curve-log.ts)

**Surfaces:** functions export

**Usage**

```ts
EllipticExp(u: number, coefficients: readonly [number, number]): [number, number]
EllipticExp(u: Scalar, coefficients: readonly [Scalar, Scalar]): [Scalar, Scalar]
EllipticExp(u: Scalar, coefficients: readonly [Scalar, Scalar]): [Scalar, Scalar]
```

**See Also:** [`EllipticExpPrime`](EllipticExpPrime.md) · [`EllipticLog`](EllipticLog.md)
<!-- END GENERATED -->

Elliptic exponential: the point `[x, y]` of `y^2 = x^3 + a x^2 + b x` at parameter `u`.

## Details

- Mathematica `EllipticExp[u, {a, b}]`. Near `u = 0` the point runs to infinity like `x ~ u^-2, y ~ -u^-3`; `u = 0` throws.

## Examples

### Basic Examples

```ts
EllipticExp(-0.5, [1, 2])[0]; // => 3.5891718041318788
EllipticExp(-0.5, [1, 2])[1]; // => 8.142282396294087
```

## See Also

[`EllipticLog`](EllipticLog.md), [`EllipticExpPrime`](EllipticExpPrime.md).
