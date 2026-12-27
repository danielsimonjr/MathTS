# EllipticThetaPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/modular-theta-nome.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/modular-theta-nome.ts)

**Surfaces:** functions export

**Usage**

```ts
EllipticThetaPrime(a: number, q: number): number
EllipticThetaPrime(a: number, u: number, q: number): number
EllipticThetaPrime(a: number, uOrQ: number, third?: number): number
```

**See Also:** [`DedekindEta`](../d/DedekindEta.md) · [`EllipticNomeQ`](EllipticNomeQ.md)
<!-- END GENERATED -->

Derivative with respect to `u` of the Jacobi theta function.

## Details

- `d/du theta_a(u, q)` for `0 <= q <= 1/2` from the Fourier series (DLMF 20.2), for the four kinds `1..4`.

## Examples

### Basic Examples

```ts
EllipticThetaPrime(1, 0.5, 0.3); // => 1.2663806017958978
```

## See Also

[`EllipticTheta`](EllipticTheta.md).
