# checkUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
checkUnits(first: UnitInstance | string | readonly (UnitInstance | string)[], second?: UnitInstance | string | Readonly<Record<string, UnitInstance | string>>): CheckUnitsResult
```

**See Also:** [`findUnits`](findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](../n-r/newUnitSystem.md) · [`prepareUnitAxis`](../n-r/prepareUnitAxis.md) · [`removeUnit`](../n-r/removeUnit.md) · [`removeUnitSystem`](../n-r/removeUnitSystem.md) · [`separateUnits`](../s-v/separateUnits.md) · [`setUnitSystem`](../s-v/setUnitSystem.md)
<!-- END GENERATED -->

Check dimensional compatibility and consistency of units, unit lists, or an equation.

## Details

- `checkUnits(u1, u2)` compares two quantities and returns `compatible` and `canConvert` together.
- `checkUnits([u1, u2, ...])` reports whether every element of the list shares one dimension.
- `checkUnits(expression, bindings?)` infers the unit of an expression string, or of a `lhs == rhs` equation, with optional symbol-to-unit bindings; the report explains a mismatch in `reason`.
- Every result carries `compatible`, `canConvert`, `isDimensionless`, and `consistent` (plus `reason` when the check fails).
- An invalid argument type throws `TypeError`.

## Examples

### Basic Examples

```ts
checkUnits(Quantity(1, 'm'), 'km').compatible; // => true
```

### Scope

```ts
checkUnits('m / s == km / h').compatible; // => true
checkUnits('m / s == km').compatible; // => false
checkUnits('m / s == km').reason;
// => 'Equation sides have incompatible dimensions: "m / s" vs "km"'
```

## See Also

[`symbolicUnits`](../s-v/symbolicUnits.md), [`separateUnits`](../s-v/separateUnits.md), and [`unitInfo`](../s-v/unitInfo.md).
