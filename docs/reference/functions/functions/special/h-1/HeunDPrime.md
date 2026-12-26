# HeunDPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/heun.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/heun.ts)

**Surfaces:** functions export

**Usage**

```ts
HeunDPrime(q: ScalarOrComplex, alpha: ScalarOrComplex, gamma: ScalarOrComplex, delta: ScalarOrComplex, epsilon: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

**See Also:** [`HeunB`](HeunB.md) · [`HeunBPrime`](HeunBPrime.md) · [`HeunC`](HeunC.md) · [`HeunCPrime`](HeunCPrime.md) · [`HeunD`](HeunD.md) · [`HeunG`](HeunG.md) · [`HeunGPrime`](HeunGPrime.md) · [`HeunT`](HeunT.md)
<!-- END GENERATED -->

Derivative with respect to `z` of the double-confluent Heun function `HeunD`.

## Details

- Wolfram `HeunDPrime`; same parameters and branch cut as `HeunD`.

## Examples

### Basic Examples

```ts
HeunDPrime(1, 1, 2, 0.5, 1, 1.3); // => -0.02386832937131555
```

## See Also

[`HeunD`](HeunD.md).
