# SpheroidalPS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalPS(n: number, m: number, gamma: number | Complex, z: number): number
```

**See Also:** [`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md) · [`SpheroidalPSPrime`](SpheroidalPSPrime.md) · [`SpheroidalQS`](SpheroidalQS.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalRadialFactor`](SpheroidalRadialFactor.md) · [`SpheroidalS1`](SpheroidalS1.md) · [`SpheroidalS1Prime`](SpheroidalS1Prime.md) · [`SpheroidalS2`](SpheroidalS2.md)
<!-- END GENERATED -->

Angular spheroidal function of the first kind `PS_{n,m}(gamma, z)`, Wolfram convention.

## Details

- Wolfram `SpheroidalPS[n, m, gamma, z]`, DLMF chapter 30 (Meixner-Schafke): the angular solution of `((1 - z^2) w')' + (lambda + gamma^2 (1 - z^2) - m^2/(1 - z^2)) w = 0` for integers `0 <= |m| <= n` and real `z`. `gamma = 0` gives the Ferrers function `P_n^m`.

## Examples

### Basic Examples

```ts
SpheroidalPS(2, 0, 1, 0.5); // => -0.09620732102974394
```

### Scope

```ts
SpheroidalPSPrime(2, 0, 1, 0.5); // => 1.5361910990545735
```

## See Also

[`SpheroidalQS`](SpheroidalQS.md), [`SpheroidalS1`](SpheroidalS1.md).
