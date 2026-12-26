# SpheroidalRadialFactor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalRadialFactor(n: number, m: number, gamma: number | Complex): number
```

**See Also:** [`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md) · [`SpheroidalPS`](SpheroidalPS.md) · [`SpheroidalPSPrime`](SpheroidalPSPrime.md) · [`SpheroidalQS`](SpheroidalQS.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalS1`](SpheroidalS1.md) · [`SpheroidalS1Prime`](SpheroidalS1Prime.md) · [`SpheroidalS2`](SpheroidalS2.md)
<!-- END GENERATED -->

Spheroidal radial factor, the normalisation `A_n^m(gamma^2)` of DLMF 30.11.4.

## Details

- Wolfram `SpheroidalRadialFactor[n, m, gamma]`: the sum of the radial expansion coefficients; the expansions of `S1` and `S2` in spherical Bessel functions divide by the factor of order `-m`.

## Examples

### Basic Examples

```ts
SpheroidalRadialFactor(2, 0, 1); // => 0.9958534780115909
```

## See Also

[`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md).
