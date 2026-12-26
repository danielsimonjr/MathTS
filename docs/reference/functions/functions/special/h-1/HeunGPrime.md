# HeunGPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/heun.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/heun.ts)

**Surfaces:** functions export

**Usage**

```ts
HeunGPrime(a: ScalarOrComplex, q: ScalarOrComplex, alpha: ScalarOrComplex, beta: ScalarOrComplex, gamma: ScalarOrComplex, delta: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

**See Also:** [`HeunB`](HeunB.md) · [`HeunBPrime`](HeunBPrime.md) · [`HeunC`](HeunC.md) · [`HeunCPrime`](HeunCPrime.md) · [`HeunD`](HeunD.md) · [`HeunDPrime`](HeunDPrime.md) · [`HeunG`](HeunG.md) · [`HeunT`](HeunT.md)
<!-- END GENERATED -->

Derivative with respect to `z` of the general Heun function `HeunG`.

## Details

- Wolfram `HeunGPrime`. Same parameters and branch cuts as `HeunG`; `z` at a singular point throws.

## Examples

### Basic Examples

```ts
HeunGPrime(0.4, 0.2, 1, 1, 2, 2, 0.3); // => -0.11134120229991762
```

## See Also

[`HeunG`](HeunG.md).
