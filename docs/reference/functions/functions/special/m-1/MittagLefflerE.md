# MittagLefflerE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/mittag-leffler.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/mittag-leffler.ts)

**Surfaces:** functions export

**Usage**

```ts
MittagLefflerE(alpha: number, z: number): number
MittagLefflerE(alpha: number, z: number | Complex): number | Complex
MittagLefflerE(alpha: number, beta: number, z: number): number
MittagLefflerE(alpha: number, beta: number, z: number | Complex): number | Complex
MittagLefflerE(alpha: number, beta: number | Complex, z?: number | Complex): number | Complex
```

<!-- END GENERATED -->

Mittag-Leffler function `E_alpha(z)`.

## Details

- Wolfram `MittagLefflerE`. The power series runs where it converges without cancellation; every other value comes from the inverse Laplace transform of `s^(alpha-beta)/(s^alpha - z)` on a parabola, with the residues of the poles to its right (Garrappa, SIAM J. Numer. Anal. 53, 2015).

## Examples

### Basic Examples

```ts
MittagLefflerE(0.5, 1); // => 5.008980080762281
```

## See Also

[`exp`](../../../arithmetic/arith-dispatch/a-l/exp.md) · [`gamma`](../../../statistics/api-bindings/b-s/gamma.md)
