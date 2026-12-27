# EllipticLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/elliptic-curve-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/elliptic-curve-log.ts)

**Surfaces:** functions export

**Usage**

```ts
EllipticLog(point: readonly [Scalar, Scalar], coefficients: readonly [Scalar, Scalar]): Scalar
```

**See Also:** [`EllipticExp`](EllipticExp.md) · [`EllipticExpPrime`](EllipticExpPrime.md)
<!-- END GENERATED -->

Elliptic logarithm of a point of the curve `y^2 = x^3 + a x^2 + b x`.

## Details

- Mathematica `EllipticLog[{x, y}, {a, b}]`: the `u` with `EllipticExp(u, [a, b]) = [x, y]`, given by `u = 1/2 integral_inf^x dt / sqrt(t^3 + a t^2 + b t)` for `y > 0` through Carlson's `RF`. Defined up to a period; the result is the principal value. A real point of the unbounded component gives a real `u`; complex points give a `Complex`.

## Examples

### Basic Examples

```ts
EllipticLog([1, 2], [1, 2]); // => -0.814337566398499
```

## See Also

[`EllipticExp`](EllipticExp.md).
