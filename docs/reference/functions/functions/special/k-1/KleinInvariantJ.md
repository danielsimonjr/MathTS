# KleinInvariantJ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-epsilon-zeta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-epsilon-zeta.ts)

**Surfaces:** functions export

**Usage**

```ts
KleinInvariantJ(tau: Complex): Complex
```

**See Also:** [`JacobiEpsilon`](../j/JacobiEpsilon.md) · [`JacobiZN`](../j/JacobiZN.md) · [`JacobiZeta`](../j/JacobiZeta.md)
<!-- END GENERATED -->

Klein's absolute invariant `J(tau) = j(tau)/1728`.

## Details

- Wolfram `KleinInvariantJ`, normalised so `J(i) = 1` and `J(exp(2 pi i/3)) = 0`. `tau` moves to the fundamental domain by `tau -> tau + 1` and `tau -> -1/tau`; there `J = E4^3/(1728 Delta)`.

## Examples

### Basic Examples

```ts
KleinInvariantJ(new Complex(0, 1)).re; // => 1.0000000000000024
KleinInvariantJ(new Complex(0, 1)).im; // => 0
```

## See Also

[`ModularLambda`](../m-1/ModularLambda.md).
