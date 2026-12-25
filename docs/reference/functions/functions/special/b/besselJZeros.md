# besselJZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/spherical-bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/spherical-bessel.ts)

**Surfaces:** functions export

**Usage**

```ts
besselJZeros(nu: number, k: number): number[]
```

**See Also:** [`hankelH1`](../h-1/hankelH1.md) · [`hankelH2`](../h-1/hankelH2.md) · [`sphericalBesselI`](../s-2/sphericalBesselI.md) · [`sphericalBesselJ`](../s-2/sphericalBesselJ.md) · [`sphericalBesselK`](../s-2/sphericalBesselK.md) · [`sphericalBesselY`](../s-2/sphericalBesselY.md)
<!-- END GENERATED -->

The first `k` positive zeros of `J_nu(x)`.

## Details

- The order `nu` can be real. The zeros come from an asymptotic guess, Newton refinement on `J` and its derivative `(J_{nu-1} - J_{nu+1})/2`, and a bracket guard.
- The count is capped at seven million and the work budget `k * max(1, |nu|)` at one hundred million; more throws.

## Examples

### Basic Examples

```ts
besselJZeros(0, 3)[0]; // => 2.404825557695773
besselJZeros(0, 3)[2]; // => 8.65372791291101
```

### Scope

```ts
besselJZeros(0.5, 2)[0]; // => 3.141592653589793
```

## See Also

[`jnpZeros`](../j/jnpZeros.md).
