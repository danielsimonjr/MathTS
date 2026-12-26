# SpheroidalQS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalQS(n: number, m: number, gamma: number | Complex, z: number): number
```

**See Also:** [`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md) · [`SpheroidalPS`](SpheroidalPS.md) · [`SpheroidalPSPrime`](SpheroidalPSPrime.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalRadialFactor`](SpheroidalRadialFactor.md) · [`SpheroidalS1`](SpheroidalS1.md) · [`SpheroidalS1Prime`](SpheroidalS1Prime.md) · [`SpheroidalS2`](SpheroidalS2.md)
<!-- END GENERATED -->

Angular spheroidal function of the second kind `QS_{n,m}(gamma, z)`.

## Details

- Wolfram `SpheroidalQS[n, m, gamma, z]`, DLMF 30.5, for real `z` in `(-1, 1)`; `gamma = 0` gives the Ferrers `Q_n^m`.

## Examples

### Basic Examples

```ts
SpheroidalQS(2, 0, 1, 0.5); // => -0.813660861047352
```

### Scope

```ts
SpheroidalQSPrime(2, 0, 1, 0.5); // => -0.7521287679480875
```

## See Also

[`SpheroidalPS`](SpheroidalPS.md).
