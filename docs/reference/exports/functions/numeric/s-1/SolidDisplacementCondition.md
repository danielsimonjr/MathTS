# SolidDisplacementCondition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mechanics/solid-mechanics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mechanics/solid-mechanics.ts)

**Surfaces:** functions export

**Usage**

```ts
SolidDisplacementCondition(predicate: SolidBoundaryPredicate, displacement: PrescribedDisplacement, options: SolidDisplacementConditionOptions = {}): SolidDisplacementConditionSpec
```

**See Also:** [`SolidFixedCondition`](SolidFixedCondition.md) · [`SolidMechanicsStrain`](SolidMechanicsStrain.md) · [`SolidMechanicsStress`](SolidMechanicsStress.md) · [`VonMisesStress`](../t-w/VonMisesStress.md)
<!-- END GENERATED -->

Dirichlet displacement boundary-condition descriptor (Wolfram `SolidDisplacementCondition`).

## Details

- `SolidDisplacementCondition(predicate, displacement, options?)` freezes the named components — `null` leaves one free — of the displacement on the boundary the predicate selects; the descriptor carries `isActive(x)`, `evaluate(x)` and the residual `residual(x, u)` for boundary assembly.

## Examples

### Basic Examples

Clamp `x`-displacement along the plane `x = 0`:

```ts
const c = SolidDisplacementCondition((x) => x[0] === 0, [0, null]);
c.isActive([0, 5]); // => true
c.isActive([1, 0]); // => false
c.evaluate([0, 3]); // => [0, null]
```

## See Also

[`SolidFixedCondition`](SolidFixedCondition.md) clamps every component, and the FE assembly reads the same descriptors.
