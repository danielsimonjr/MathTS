# HeunB

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/heun.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/heun.ts)

**Surfaces:** functions export

**Usage**

```ts
HeunB(q: ScalarOrComplex, alpha: ScalarOrComplex, gamma: ScalarOrComplex, delta: ScalarOrComplex, epsilon: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

**See Also:** [`HeunBPrime`](HeunBPrime.md) · [`HeunC`](HeunC.md) · [`HeunCPrime`](HeunCPrime.md) · [`HeunD`](HeunD.md) · [`HeunDPrime`](HeunDPrime.md) · [`HeunG`](HeunG.md) · [`HeunGPrime`](HeunGPrime.md) · [`HeunT`](HeunT.md)
<!-- END GENERATED -->

Biconfluent Heun function, the local solution with `y(0) = 1` and `y'(0) = 0`.

## Details

- Wolfram `HeunB(q, alpha, gamma, delta, epsilon, z)`: the solution of the biconfluent equation (DLMF section 31.12, Wolfram parameter convention) fixed by the double condition at 0.

## Examples

### Basic Examples

```ts
HeunB(1, 1, 2, 3, 0.5, 0.3); // => 1.1220686530502102
```

### Scope

```ts
HeunBPrime(1, 1, 2, 3, 0.5, 0.3); // => 0.3206576866416191
```

## See Also

[`HeunC`](HeunC.md), [`HeunBPrime`](HeunBPrime.md).
