# SpheroidalS1Prime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalS1Prime(n: number, m: number, gamma: number, z: number): number
```

**See Also:** [`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md) · [`SpheroidalPS`](SpheroidalPS.md) · [`SpheroidalPSPrime`](SpheroidalPSPrime.md) · [`SpheroidalQS`](SpheroidalQS.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalRadialFactor`](SpheroidalRadialFactor.md) · [`SpheroidalS1`](SpheroidalS1.md) · [`SpheroidalS2`](SpheroidalS2.md)
<!-- END GENERATED -->

Derivative with respect to `z` of `SpheroidalS1`.

## Details

- Wolfram `SpheroidalS1Prime`; for `|m| = 1` it is infinite at `z = 1`.

## Examples

### Basic Examples

```ts
SpheroidalS1Prime(2, 0, 1, 1.5); // => 0.1507203793197104
```

## See Also

[`SpheroidalS1`](SpheroidalS1.md).
