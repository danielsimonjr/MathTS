# SpheroidalS2Prime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalS2Prime(n: number, m: number, gamma: number, z: number): number
```

**See Also:** [`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md) · [`SpheroidalPS`](SpheroidalPS.md) · [`SpheroidalPSPrime`](SpheroidalPSPrime.md) · [`SpheroidalQS`](SpheroidalQS.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalRadialFactor`](SpheroidalRadialFactor.md) · [`SpheroidalS1`](SpheroidalS1.md) · [`SpheroidalS1Prime`](SpheroidalS1Prime.md)
<!-- END GENERATED -->

Derivative with respect to `z` of `SpheroidalS2`.

## Details

- Wolfram `SpheroidalS2Prime`; `z = 1` and `gamma = 0` give `Infinity`.

## Examples

### Basic Examples

```ts
SpheroidalS2Prime(2, 0, 1, 2); // => 1.074079139877773
```

## See Also

[`SpheroidalS2`](SpheroidalS2.md).
