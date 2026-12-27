# HeunC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/heun.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/heun.ts)

**Surfaces:** functions export

**Usage**

```ts
HeunC(q: ScalarOrComplex, alpha: ScalarOrComplex, gamma: ScalarOrComplex, delta: ScalarOrComplex, epsilon: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

**See Also:** [`HeunB`](HeunB.md) · [`HeunBPrime`](HeunBPrime.md) · [`HeunCPrime`](HeunCPrime.md) · [`HeunD`](HeunD.md) · [`HeunDPrime`](HeunDPrime.md) · [`HeunG`](HeunG.md) · [`HeunGPrime`](HeunGPrime.md) · [`HeunT`](HeunT.md)
<!-- END GENERATED -->

Confluent Heun function, the regular-at-0 solution of the two-singular-point ODE.

## Details

- Solves `y'' + (gamma/z + delta/(z-1) + epsilon) y' + (alpha z - q)/(z(z-1)) y = 0` with `y(0) = 1`, so `y'(0) = -q/gamma` (Wolfram `HeunC`, DLMF section 31.12). Branch cut `[1, Infinity)`.

## Examples

### Basic Examples

```ts
HeunC(1, 1, 2, 0.5, 1, 0.3); // => 0.8600977256111285
```

### Scope

```ts
HeunCPrime(1, 1, 2, 0.5, 1, 0.3); // => -0.4366938518741642
```

## See Also

[`HeunG`](HeunG.md), [`HeunCPrime`](HeunCPrime.md).
