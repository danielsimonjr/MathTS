# SolidFixedCondition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mechanics/solid-mechanics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mechanics/solid-mechanics.ts)

**Surfaces:** functions export

**Usage**

```ts
SolidFixedCondition(predicate: SolidBoundaryPredicate, dimensionOrOptions?: 2 | 3 | SolidFixedConditionOptions): SolidFixedConditionSpec
```

**See Also:** [`SolidDisplacementCondition`](SolidDisplacementCondition.md) · [`SolidMechanicsStrain`](SolidMechanicsStrain.md) · [`SolidMechanicsStress`](SolidMechanicsStress.md) · [`VonMisesStress`](../t-w/VonMisesStress.md)
<!-- END GENERATED -->

Clamped (zero-displacement) boundary condition (Wolfram `SolidFixedCondition`).

## Details

- `SolidFixedCondition(predicate, dimensionOrOptions?)` pins every displacement component to zero on the selected boundary; the descriptor exposes `isActive(x)`, `evaluate(x)` and the residual for assembly, with dimension `2` or `3`.

## Examples

### Basic Examples

A wall at `x = 0`:

```ts
const f = SolidFixedCondition((x) => x[0] === 0, 2);
f.isActive([0, 5]); // => true
f.evaluate([0, 3]); // => [0, 0]
```

## See Also

[`SolidDisplacementCondition`](SolidDisplacementCondition.md) prescribes selected components instead.
