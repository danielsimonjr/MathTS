# getUnitDef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-definitions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-definitions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
getUnitDef(name: string): UnitDef | undefined
```

**See Also:** [`dim`](../a-f/dim.md)
<!-- END GENERATED -->

Look up the exact (non-prefixed) definition of a named unit.

## Details

- The lookup reads the combined unit table of base, derived and alias unit names, for example `'ft'` (multiplier `0.3048`), `'degC'` (with offset), or `'Ω'` (alias of `ohm`).
- The returned definition carries `multiplier`, `dimensions`, the optional `offset` for affine scales, and whether SI prefixes may apply.
- An unknown name returns `undefined` instead of throwing; prefixed spellings (`'km'`) are not in the table and also return `undefined`.

## Examples

### Basic Examples

```ts
getUnitDef('ft').multiplier; // => 0.3048
getUnitDef('notAUnit'); // => undefined
```

## See Also

[`unitInfo`](../s-v/unitInfo.md), [`findUnits`](../a-f/findUnits.md), and [`getUnitSystem`](getUnitSystem.md).
