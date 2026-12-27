# NondimensionalizationTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
NondimensionalizationTransform(variables: readonly NondimensionalVariableInput[], options?: NondimensionalizationOptions): NondimensionalizationResult
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`Quantity`](Quantity.md) · [`QuantityArray`](QuantityArray.md)
<!-- END GENERATED -->

Compute Buckingham pi groups and dimensionless substitutions for a variable system.

## Details

- Input: `QuantityVariable` values or `{ name, unit | dimensions }` records.
- The exact rational dimension matrix is reduced by rank-revealing elimination; `rank` repeating variables form the basis, and `piGroups` lists the independent dimensionless groups with exact exponents and a symbolic expression each.
- `characteristicScales` gives the scale of each variable in terms of repeating variables, and `substitutionRules` rewrites each variable as `var_star * scale`.
- `options.repeating` prefers named repeating variables; `options.equations` rewrites expression strings in terms of the dimensionless variables.

## Examples

### Basic Examples

```ts
const ndt = NondimensionalizationTransform([
  QuantityVariable('rho', 'MassDensity'),
  QuantityVariable('v', 'Speed'),
  QuantityVariable('L', 'Length'),
  QuantityVariable('mu', 'DynamicViscosity'),
]);
ndt.repeatingVariables; // => ["rho", "v", "L"]
ndt.piGroups.map((g) => g.expression); // => ["mu / (rho * v * L)"]
ndt.characteristicScales.mu; // => "rho * v * L"
```

## See Also

[`QuantityVariable`](QuantityVariable.md), [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md), and [`evaluateWithUnits`](../a-f/evaluateWithUnits.md).
