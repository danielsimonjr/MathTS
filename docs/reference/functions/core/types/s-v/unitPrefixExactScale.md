# unitPrefixExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
unitPrefixExactScale(prefix: UnitPrefix): ExactScale
```

**See Also:** [`getUnitPrefix`](../g-m/getUnitPrefix.md) · [`getUnitRow`](../g-m/getUnitRow.md) · [`namedExactScale`](../n-r/namedExactScale.md) · [`readUnitScale`](../n-r/readUnitScale.md) · [`unitRowExactOffset`](unitRowExactOffset.md) · [`unitRowExactScale`](unitRowExactScale.md) · [`unitRowValue`](unitRowValue.md)
<!-- END GENERATED -->

The exact factor of a unit prefix.

## Details

- `unitPrefixExactScale(prefix)` turns a `UnitPrefix` (`{ radix, power }`) into its exact scale — `radix^power` — so `k` (10³) and `Ki` (1024¹) both stay exact.
- An SI prefix carries radix `10` and an IEC binary prefix radix `1024`; the power may be negative (milli) or up to 30 (quetta).
- The result composes with the unit scales: a prefixed unit's exact scale is the row scale times this one.

## Options

- None.

## Examples

### Basic Examples

```ts
exactScaleToNumber(unitPrefixExactScale({ radix: 10, power: 3, scientific: true })); // => 1000
exactScaleToNumber(unitPrefixExactScale({ radix: 10, power: -6, scientific: true })); // => 1e-6
```

## See Also

[`getUnitPrefix`](../g-m/getUnitPrefix.md) resolves the prefix for a unit, and [`powerExactScale`](../n-r/powerExactScale.md) is the exact power this reads through.
