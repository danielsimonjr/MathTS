# QuantityVariableIdentifier

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
QuantityVariableIdentifier(qv: QuantityVariableValue): string
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-l/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-l/IndependentUnitDimension.md) · [`MeanAround`](MeanAround.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`Quantity`](Quantity.md)
<!-- END GENERATED -->

Return the symbolic identifier of a quantity variable (Wolfram `QuantityVariableIdentifier` parity).

## Details

- The identifier is the trimmed string that the variable was built with, for example `"v"`, `"F"` or `"m"`.
- A non-`QuantityVariable` input throws `TypeError`.

## Examples

### Basic Examples

```ts
QuantityVariableIdentifier(QuantityVariable('v', 'Speed')); // => "v"
QuantityVariableIdentifier(QuantityVariable('F', 'Force')); // => "F"
```

## See Also

`QuantityVariable`, `QuantityVariablePhysicalQuantity`, and `QuantityVariableCanonicalUnit`.
