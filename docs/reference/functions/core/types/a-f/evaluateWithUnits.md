# evaluateWithUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/symbolic-units.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/symbolic-units.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
evaluateWithUnits(expr: string, bindings?: Readonly<Record<string, UnitInstance | number | string>>, options?: EvaluateWithUnitsOptions): UnitInstance | number
```

**See Also:** [`symbolicUnits`](../s-v/symbolicUnits.md)
<!-- END GENERATED -->

Evaluate an expression with unit-carrying quantities and physical constants.

## Details

- Bindings accept numbers, `Unit` instances, and parseable unit strings; number literals may also be written directly into the expression (`'5 m + 200 cm'`).
- Built-in CODATA 2022 constants resolve by name: `c`, `hbar`, `G`, `k_B`, `m_e`, `N_A`, and the rest of the physical-constant factory set, so `'m * c^2'` works with a mass binding.
- `options.targetUnit` converts the result, and `options.system` converts with `toUnitSystem`.
- A purely dimensionless result returns a plain number; a dimensionally inconsistent operation throws `DimensionMismatchError`.

## Examples

### Basic Examples

```ts
String(evaluateWithUnits('5 m + 200 cm')); // => "7 m"
String(evaluateWithUnits('m * c^2', { m: '1 kg' })); // => "89.87551787368176 PJ"
```

### Scope

```ts
String(evaluateWithUnits('m * c^2', { m: '1 kg' }, { targetUnit: 'kWh' })); // => "2.4965421631578266e+10 kWh"
```

## See Also

[`symbolicUnits`](../s-v/symbolicUnits.md), [`Quantity`](../n-r/Quantity.md), and [`toUnitSystem`](../s-v/toUnitSystem.md).
