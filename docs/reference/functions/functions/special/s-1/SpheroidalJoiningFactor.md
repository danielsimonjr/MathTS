# SpheroidalJoiningFactor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalJoiningFactor(n: number, m: number, gamma: number): number
```

**See Also:** [`SpheroidalPS`](SpheroidalPS.md) · [`SpheroidalPSPrime`](SpheroidalPSPrime.md) · [`SpheroidalQS`](SpheroidalQS.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalRadialFactor`](SpheroidalRadialFactor.md) · [`SpheroidalS1`](SpheroidalS1.md) · [`SpheroidalS1Prime`](SpheroidalS1Prime.md) · [`SpheroidalS2`](SpheroidalS2.md)
<!-- END GENERATED -->

Spheroidal joining factor `K_n^m(gamma)` of DLMF 30.11.8-30.11.10.

## Details

- Wolfram `SpheroidalJoiningFactor[n, m, gamma]`: the factor in `S1_{n,m}(gamma, z) = K PS_{n,m}(gamma, z)`, where `PS` for `z > 1` is the type-3 continuation with the factor `(z^2 - 1)^(m/2)`.

## Examples

### Basic Examples

```ts
SpheroidalJoiningFactor(2, 0, 1); // => 0.0442724412730145
```

## See Also

[`SpheroidalRadialFactor`](SpheroidalRadialFactor.md), [`SpheroidalS1`](SpheroidalS1.md).
