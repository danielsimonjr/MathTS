# HeunG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/heun.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/heun.ts)

**Surfaces:** functions export

**Usage**

```ts
HeunG(a: ScalarOrComplex, q: ScalarOrComplex, alpha: ScalarOrComplex, beta: ScalarOrComplex, gamma: ScalarOrComplex, delta: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

**See Also:** [`HeunB`](HeunB.md) · [`HeunBPrime`](HeunBPrime.md) · [`HeunC`](HeunC.md) · [`HeunCPrime`](HeunCPrime.md) · [`HeunD`](HeunD.md) · [`HeunDPrime`](HeunDPrime.md) · [`HeunGPrime`](HeunGPrime.md) · [`HeunT`](HeunT.md)
<!-- END GENERATED -->

General Heun function, the local solution of the four-singular-point ODE with `y(0) = 1`.

## Details

- Solves `y'' + (gamma/z + delta/(z-1) + epsilon/(z-a)) y' + (alpha beta z - q)/(z(z-1)(z-a)) y = 0` with `epsilon = alpha + beta + 1 - gamma - delta`, regular at 0, so `y'(0) = q/(gamma a)` (Wolfram `HeunG`, DLMF section 31.12).
- Branch cuts run from 1 and from `a` away from the origin. `z` equal to a singular point `0, 1, a` throws.
- All seven parameters accept real or complex values; the value near the normal point comes from the power series, and analytic continuation carries the plane by polynomial-in-log expansions. Derivatives: [\`HeunGPrime\`](HeunGPrime.md).

## Examples

### Basic Examples

```ts
HeunG(0.4, 0.2, 1, 1, 2, 2, 0.3); // => 1.0416772812581567
```

## See Also

[`HeunC`](HeunC.md), [`HeunGPrime`](HeunGPrime.md).
