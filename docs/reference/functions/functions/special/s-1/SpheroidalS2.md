# SpheroidalS2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spheroidal-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spheroidal-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SpheroidalS2(n: number, m: number, gamma: number, z: number): number
```

**See Also:** [`SpheroidalJoiningFactor`](SpheroidalJoiningFactor.md) · [`SpheroidalPS`](SpheroidalPS.md) · [`SpheroidalPSPrime`](SpheroidalPSPrime.md) · [`SpheroidalQS`](SpheroidalQS.md) · [`SpheroidalQSPrime`](SpheroidalQSPrime.md) · [`SpheroidalRadialFactor`](SpheroidalRadialFactor.md) · [`SpheroidalS1`](SpheroidalS1.md) · [`SpheroidalS1Prime`](SpheroidalS1Prime.md)
<!-- END GENERATED -->

Radial spheroidal function of the second kind `S2_{n,m}(gamma, z)`.

## Details

- Wolfram `SpheroidalS2[n, m, gamma, z]`, DLMF 30.11, for real `z > 1`; it behaves like `y_n(gamma z)` for large `z`, with the Wronskian `S1 S2' - S1' S2 = 1/(gamma (z^2 - 1))`. `z = 1` and `gamma = 0` give `Infinity`.

## Examples

### Basic Examples

```ts
SpheroidalS2(2, 0, 1, 2); // => -0.8758155169129973
```

### Scope

```ts
SpheroidalS2Prime(2, 0, 1, 2); // => 1.074079139877773
```

## See Also

[`SpheroidalS1`](SpheroidalS1.md).
