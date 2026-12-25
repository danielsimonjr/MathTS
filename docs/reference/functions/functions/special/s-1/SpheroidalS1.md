# SpheroidalS1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalS1(n: number, m: number, gamma: number, z: number): number
```

**See Also:** [`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md) · [`SpheroidalPS`](SpheroidalPS.md) · [`SpheroidalPSPrime`](SpheroidalPSPrime.md) · [`SpheroidalQS`](SpheroidalQS.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalRadialFactor`](SpheroidalRadialFactor.md) · [`SpheroidalS1Prime`](SpheroidalS1Prime.md) · [`SpheroidalS2`](SpheroidalS2.md)
<!-- END GENERATED -->

Radial spheroidal function of the first kind `S1_{n,m}(gamma, z)`.

## Details

- Wolfram `SpheroidalS1[n, m, gamma, z]`, DLMF 30.11, for real `z >= 1`; it behaves like `j_n(gamma z)` for large `z`.

## Examples

### Basic Examples

```ts
SpheroidalS1(2, 0, 1, 1.5); // => 0.1134883113489321
```

### Scope

```ts
SpheroidalS1Prime(2, 0, 1, 1.5); // => 0.1507203793197104
```

## See Also

[`SpheroidalS2`](SpheroidalS2.md), [`SpheroidalPS`](SpheroidalPS.md).
