# HeunT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/heun.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/heun.ts)

**Surfaces:** functions export

**Usage**

```ts
HeunT(q: ScalarOrComplex, alpha: ScalarOrComplex, gamma: ScalarOrComplex, delta: ScalarOrComplex, epsilon: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

**See Also:** [`HeunB`](HeunB.md) · [`HeunBPrime`](HeunBPrime.md) · [`HeunC`](HeunC.md) · [`HeunCPrime`](HeunCPrime.md) · [`HeunD`](HeunD.md) · [`HeunDPrime`](HeunDPrime.md) · [`HeunG`](HeunG.md) · [`HeunGPrime`](HeunGPrime.md)
<!-- END GENERATED -->

Triconfluent Heun function, entire in `z`.

## Details

- Wolfram `HeunT(q, alpha, gamma, delta, epsilon, z)`: `y'' + (gamma + delta z + epsilon z^2) y' + (alpha z - q) y = 0` with `y(0) = 1` and `y'(0) = 0`; no singular point inside, so the function is entire.

## Examples

### Basic Examples

```ts
HeunT(1, 1, 2, 0.5, 1, 0.3); // => 1.033201407334426
```

## See Also

[`HeunD`](HeunD.md), [`HeunTPrime`](HeunTPrime.md).
