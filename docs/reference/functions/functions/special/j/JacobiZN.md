# JacobiZN

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-epsilon-zeta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-epsilon-zeta.ts)

**Surfaces:** functions export

**Usage**

```ts
JacobiZN(u: number, m: number): number | Complex
```

**See Also:** [`JacobiEpsilon`](JacobiEpsilon.md) · [`JacobiZeta`](JacobiZeta.md) · [`KleinInvariantJ`](../k-1/KleinInvariantJ.md)
<!-- END GENERATED -->

Jacobi zeta of the argument `u`: `zn(u | m) = epsilon(u | m) - u E(m)/K(m)`.

## Details

- Wolfram `JacobiZN`; for `m <= 1` the same function as the MATLAB `jacobiZeta`. `m > 1` gives a `Complex`, because `K(m)` and `E(m)` are complex.

## Examples

### Basic Examples

```ts
JacobiZN(0.5, 0.3); // => 0.0666080512158658
```

### Properties and Relations

```ts
JacobiZN(0.5, 0.3) === jacobiZeta(0.5, 0.3); // => true
```

## See Also

[`JacobiZeta`](JacobiZeta.md), [`JacobiEpsilon`](JacobiEpsilon.md).
