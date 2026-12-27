# JacobiZeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-epsilon-zeta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-epsilon-zeta.ts)

**Surfaces:** functions export

**Usage**

```ts
JacobiZeta(phi: number, m: number): number
```

**See Also:** [`JacobiEpsilon`](JacobiEpsilon.md) · [`JacobiZN`](JacobiZN.md) · [`KleinInvariantJ`](../k-1/KleinInvariantJ.md)
<!-- END GENERATED -->

Jacobi zeta function of the amplitude: `Z(phi | m) = E(phi | m) - F(phi | m) E(m)/K(m)`.

## Details

- Wolfram `JacobiZeta`; the first argument is an angle. The MATLAB `jacobiZeta` and `JacobiZN` take the argument `u = F(phi)`: `JacobiZeta(JacobiAmplitude(u, m), m) = jacobiZeta(u, m)`.

## Examples

### Basic Examples

```ts
JacobiZeta(0.5, 0.3); // => 0.06715126391766502
```

### Properties and Relations

```ts
JacobiZeta(jacobiAM(0.5, 0.3), 0.3); // => 0.06660805121586583
```

## See Also

[`JacobiZN`](JacobiZN.md), [`JacobiEpsilon`](JacobiEpsilon.md).
