# HeunTPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/heun.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/heun.ts)

**Surfaces:** functions export

**Usage**

```ts
HeunTPrime(q: ScalarOrComplex, alpha: ScalarOrComplex, gamma: ScalarOrComplex, delta: ScalarOrComplex, epsilon: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

**See Also:** [`HeunB`](HeunB.md) · [`HeunBPrime`](HeunBPrime.md) · [`HeunC`](HeunC.md) · [`HeunCPrime`](HeunCPrime.md) · [`HeunD`](HeunD.md) · [`HeunDPrime`](HeunDPrime.md) · [`HeunG`](HeunG.md) · [`HeunGPrime`](HeunGPrime.md)
<!-- END GENERATED -->

Derivative with respect to `z` of the triconfluent Heun function `HeunT`.

## Details

- Wolfram `HeunTPrime`; same parameters as `HeunT`.

## Examples

### Basic Examples

```ts
HeunTPrime(1, 1, 2, 0.5, 1, 0.3); // => 0.1868130041728016
```

## See Also

[`HeunT`](HeunT.md).
