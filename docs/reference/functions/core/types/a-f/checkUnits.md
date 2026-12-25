# checkUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
checkUnits(first: UnitInstance | string | readonly (UnitInstance | string)[], second?: UnitInstance | string | Readonly<Record<string, UnitInstance | string>>): CheckUnitsResult
```

**See Also:** [`findUnits`](findUnits.md) · [`getUnitSystem`](../g-l/getUnitSystem.md) · [`newUnitSystem`](../m-q/newUnitSystem.md) · [`prepareUnitAxis`](../m-q/prepareUnitAxis.md) · [`removeUnit`](../r-u/removeUnit.md) · [`removeUnitSystem`](../r-u/removeUnitSystem.md) · [`separateUnits`](../r-u/separateUnits.md) · [`setUnitSystem`](../r-u/setUnitSystem.md)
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

`symbolicUnits`, `separateUnits`, and `unitInfo`.
