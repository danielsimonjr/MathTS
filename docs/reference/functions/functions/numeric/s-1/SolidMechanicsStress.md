# SolidMechanicsStress

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mechanics/solid-mechanics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mechanics/solid-mechanics.ts)

**Surfaces:** functions export

**Usage**

```ts
SolidMechanicsStress(strainInput: NativeMatrixInput<number[][]> | SolidMechanicsStrainResult, material: SolidMechanicsMaterial, options: SolidMechanicsStressOptions = {}): SolidMechanicsStressResult
```

**See Also:** [`SolidDisplacementCondition`](SolidDisplacementCondition.md) · [`SolidFixedCondition`](SolidFixedCondition.md) · [`SolidMechanicsStrain`](SolidMechanicsStrain.md) · [`VonMisesStress`](../t-w/VonMisesStress.md)
<!-- END GENERATED -->

Cauchy stress from strain under linear elasticity (Wolfram `SolidMechanicsStress`).

## Details

- `SolidMechanicsStress(strain, material, options?)` applies Hooke's law to the symmetric strain tensor — 3-D, 2-D plane stress or plane strain, the general anisotropic Voigt stiffness matrix `C`, or a thermoelastic strain shift — and returns the stress result `{ tensor, voigt, principal, invariants... }`.
- The material carries the elastic moduli (`youngModulus`/`poissonRatio` or `lambda`/`mu`); `options.fromDisplacementGradient` accepts a raw displacement gradient.

## Examples

### Basic Examples

Uniaxial strain under steel-like moduli:

```ts
const r = SolidMechanicsStress(
  [
    [0.001, 0],
    [0, 0],
  ],
  { youngModulus: 200e9, poissonRatio: 0.3 }
);
r.voigt[0]; // => 219780219.7802198
```

## See Also

[`SolidMechanicsStrain`](SolidMechanicsStrain.md) builds the input, and [`VonMisesStress`](../t-w/VonMisesStress.md) reduces the output.
