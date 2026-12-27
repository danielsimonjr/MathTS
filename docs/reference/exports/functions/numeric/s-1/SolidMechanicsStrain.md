# SolidMechanicsStrain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mechanics/solid-mechanics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mechanics/solid-mechanics.ts)

**Surfaces:** functions export

**Usage**

```ts
SolidMechanicsStrain(input: NativeMatrixInput<number[][]>, options?: SolidMechanicsStrainOptions): SolidMechanicsStrainResult
SolidMechanicsStrain(field: (x: number[]) => number[], point: ScientificVector, options?: SolidMechanicsStrainOptions): SolidMechanicsStrainResult
SolidMechanicsStrain(input: NativeMatrixInput<number[][]> | ((x: number[]) => number[]), pointOrOptions?: ScientificVector | SolidMechanicsStrainOptions, maybeOptions?: SolidMechanicsStrainOptions): SolidMechanicsStrainResult
```

**See Also:** [`SolidDisplacementCondition`](SolidDisplacementCondition.md) · [`SolidFixedCondition`](SolidFixedCondition.md) · [`SolidMechanicsStress`](SolidMechanicsStress.md) · [`VonMisesStress`](../t-w/VonMisesStress.md)
<!-- END GENERATED -->

Strain tensor and invariants of a displacement field (Wolfram `SolidMechanicsStrain`).

## Details

- `SolidMechanicsStrain(input, pointOrOptions?)` reduces the displacement gradient `H = grad u` (a 2x2/3x3 matrix) or a displacement callback evaluated at a point to the strain result `{ tensor, voigt, principal, volumetric, deviatoric, effective }`, under the infinitesimal ('linear', default) or Green-Lagrange ('greenLagrange') model.

## Examples

### Basic Examples

A uniaxial displacement field at a point:

```ts
SolidMechanicsStrain((x) => [0.01 * x[0], 0], [0.5, 0.5]).voigt.map((v) => +v.toFixed(6)); // => [0.01, 0, 0]
```

## See Also

[`SolidMechanicsStress`](SolidMechanicsStress.md) applies the constitutive law, and [`VonMisesStress`](../t-w/VonMisesStress.md) reduces the result.
