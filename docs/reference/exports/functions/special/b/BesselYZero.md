# BesselYZero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-zero.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-zero.ts)

**Surfaces:** functions export

**Usage**

```ts
BesselYZero(nu: number, k: number): number
```

<!-- END GENERATED -->

The `k`-th positive zero of the Bessel function of the second kind `Y_nu(x)`.

## Details

- `k` counts from 1; the order `nu` can be real. `BesselYZero(0.5, 1)` is `pi/2` for the half order.
- The start value switches between McMahon's asymptotic expansion (DLMF 10.21.19) and Olver's uniform Airy one (DLMF 10.21.40) for a large order and small `k`; a third-order Halley step using the derivative identity and Bessel's equation refines the root.
- The index is capped at seven million and the work budget at `k * max(1, |nu|)` of one hundred million; more throws.

## Examples

### Basic Examples

```ts
BesselYZero(0, 1); // => 0.8935769662791675
BesselYZero(0.5, 1); // => 1.5707963267948963
```

### Properties and Relations

```ts
BesselYZero(0, 1) === y0Zeros(1).zeros[0]; // => true
```

## See Also

[`ynZeros`](../y-z/ynZeros.md), [`y0Zeros`](../y-z/y0Zeros.md).
