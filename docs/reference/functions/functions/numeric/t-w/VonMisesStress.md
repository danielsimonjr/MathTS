# VonMisesStress

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mechanics/solid-mechanics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mechanics/solid-mechanics.ts)

**Surfaces:** functions export

**Usage**

```ts
VonMisesStress(stressInput: VonMisesStressInput, options: VonMisesStressOptions = {}): number
```

**See Also:** [`SolidDisplacementCondition`](../s-1/SolidDisplacementCondition.md) · [`SolidFixedCondition`](../s-1/SolidFixedCondition.md) · [`SolidMechanicsStrain`](../s-1/SolidMechanicsStrain.md) · [`SolidMechanicsStress`](../s-1/SolidMechanicsStress.md)
<!-- END GENERATED -->

Von Mises equivalent
stress of a stress tensor.

## Details

- `VonMisesStress(stress)` reduces the stress state — a Voigt-ordered vector `[sxx, syy, szz, sxy, sxz, syz]` or a symmetric 2x2/3x3 tensor — to the scalar equivalent stress of the distortion-energy failure criterion.

## Examples

### Basic Examples

A uniaxial-plus-shear state:

```ts
VonMisesStress([100, -40, 60, 0, 0, 0]); // => 124.89995996796796
```

## See Also

[`SolidMechanicsStress`](../s-1/SolidMechanicsStress.md) builds the tensor from strain, and the mechanics strain pages carry the invariants.
