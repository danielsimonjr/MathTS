# HeunD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/heun.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/heun.ts)

**Surfaces:** functions export

**Usage**

```ts
HeunD(q: ScalarOrComplex, alpha: ScalarOrComplex, gamma: ScalarOrComplex, delta: ScalarOrComplex, epsilon: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

**See Also:** [`HeunB`](HeunB.md) · [`HeunBPrime`](HeunBPrime.md) · [`HeunC`](HeunC.md) · [`HeunCPrime`](HeunCPrime.md) · [`HeunDPrime`](HeunDPrime.md) · [`HeunG`](HeunG.md) · [`HeunGPrime`](HeunGPrime.md) · [`HeunT`](HeunT.md)
<!-- END GENERATED -->

Double-confluent Heun function, the solution with `y(1) = 1` and `y'(1) = 0`.

## Details

- Wolfram `HeunD(q, alpha, gamma, delta, epsilon, z)`: `z^2 y'' + (gamma + delta z + epsilon z^2) y' + (alpha z - q) y = 0` with the condition at the ordinary point 1; the origin is an irregular singular point. Branch cut `(-Infinity, 0]`, taking the value of the upper side.

## Examples

### Basic Examples

```ts
HeunD(1, 1, 2, 0.5, 1, 1.3); // => 0.9972239443310427
```

## See Also

[`HeunT`](HeunT.md), [`HeunDPrime`](HeunDPrime.md).
