# JacobiEpsilon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-epsilon-zeta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-epsilon-zeta.ts)

**Surfaces:** functions export

**Usage**

```ts
JacobiEpsilon(u: number, m: number): number
```

**See Also:** [`JacobiZN`](JacobiZN.md) · [`JacobiZeta`](JacobiZeta.md) · [`KleinInvariantJ`](../k-1/KleinInvariantJ.md)
<!-- END GENERATED -->

Jacobi's epsilon function `epsilon(u | m) = E(am(u | m) | m)`.

## Details

- Wolfram `JacobiEpsilon`: the incomplete elliptic integral of the second kind at the amplitude of `u`.

## Examples

### Basic Examples

```ts
JacobiEpsilon(0.5, 0.3); // => 0.48826974764224074
```

## See Also

[`JacobiZN`](JacobiZN.md), [`JacobiZeta`](JacobiZeta.md).
