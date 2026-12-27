# SpheroidalPSPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalPSPrime(n: number, m: number, gamma: number | Complex, z: number): number
```

**See Also:** [`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md) · [`SpheroidalPS`](SpheroidalPS.md) · [`SpheroidalQS`](SpheroidalQS.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalRadialFactor`](SpheroidalRadialFactor.md) · [`SpheroidalS1`](SpheroidalS1.md) · [`SpheroidalS1Prime`](SpheroidalS1Prime.md) · [`SpheroidalS2`](SpheroidalS2.md)
<!-- END GENERATED -->

Derivative with respect to `z` of `SpheroidalPS`.

## Details

- Wolfram `SpheroidalPSPrime`; for `|m| = 1` it is infinite at `z = +-1`.

## Examples

### Basic Examples

```ts
SpheroidalPSPrime(2, 0, 1, 0.5); // => 1.5361910990545735
```

## See Also

[`SpheroidalPS`](SpheroidalPS.md).
