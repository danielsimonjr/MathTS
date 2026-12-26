# AroundReplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
AroundReplace(target: string | ((vars: Record<string, number>) => number), replacements: Readonly<Record<string, AroundBinding>>): AroundValue<number>
AroundReplace(target: (...args: number[]) => number, replacements: readonly AroundBinding[]): AroundValue<number>
AroundReplace(target: (...args: number[]) => number, replacements: VectorAroundValue): AroundValue<number>
AroundReplace(target: string, replacements: VectorAroundValue, names: readonly string[]): AroundValue<number>
```

**See Also:** [`Around`](Around.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md) · [`QuantityArray`](../n-r/QuantityArray.md)
<!-- END GENERATED -->

Propagate first-order Gaussian uncertainty through an expression or function (Wolfram `AroundReplace` parity).

## Details

- Targets: an expression string (`'x^2 * sin(y)'`) with a variable map, a callback over a variable map, or a positional callback.
- Bindings: a `Record<string, number | Around | Unit>` map, a positional array, or a `VectorAround` whose covariance matrix is included (`variance = gᵀ C g` with the gradient by central differences).
- Derivatives use central differences; the step balances rounding and truncation error.
- `names` bind the components of a `VectorAround` to symbols of an expression string; they must otherwise be omitted.
- Returns an `Around` of the nominal value and the propagated standard uncertainty.

## Examples

### Basic Examples

```ts
AroundReplace((x, y) => x + y, VectorAround([1, 2], [0.1, 0.2])).uncertainty;
// => 0.22360679775284875
```

### Scope

```ts
AroundReplace('x * y', VectorAround([1, 2], [0.1, 0.2]), ['x', 'y']).uncertainty;
// => 0.28284271247461906
AroundReplace('x^2 * sin(y)', { x: Around(2, 0.1), y: Around(1, 0.05) }).uncertainty;
// => 0.35350927879490057
```

## See Also

[`Around`](Around.md), [`VectorAround`](../s-v/VectorAround.md), and [`MeanAround`](../g-m/MeanAround.md).
