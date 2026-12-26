# symbolicUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/symbolic-units.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/symbolic-units.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
symbolicUnits(expr: string, bindings?: Readonly<Record<string, string | UnitInstance | QuantityVariableValue>>): SymbolicUnitsResult
```

**See Also:** [`evaluateWithUnits`](../a-f/evaluateWithUnits.md)
<!-- END GENERATED -->

Propagate units and SI dimensions through a symbolic expression.

## Details

- Bindings come from `QuantityVariable` values, `Unit` instances, or unit strings; every binding is reduced to a valueless unit, so the check is symbolic (a `Unit` of `1 kg` for a `Mass` variable).
- Built-in CODATA 2022 constants are available by name in the expression: `c`, `hbar`, `G`, `k_B`, `N_A`, and the rest of the physical-constant factory set.
- The result carries `unitString`, the seven-component `dimensions` record, the exact rational `siDimensions` vector, and `isDimensionless`.
- A dimensionally inconsistent operation throws `DimensionMismatchError`.

## Examples

### Basic Examples

```ts
symbolicUnits('0.5 * m * v^2', { m: 'kg', v: 'm / s' }).unitString; // => "(kg m^2) / s^2"
```

### Scope

```ts
symbolicUnits('0.5 * m * v^2', { m: 'kg', v: 'm / s' }).isDimensionless; // => false
```

## See Also

[`evaluateWithUnits`](../a-f/evaluateWithUnits.md), [`QuantityVariable`](../n-r/QuantityVariable.md), and [`checkUnits`](../a-f/checkUnits.md).
