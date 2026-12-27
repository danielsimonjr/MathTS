# unitInfo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unitInfo(name: string): UnitInfoResult
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](../n-r/newUnitSystem.md) · [`prepareUnitAxis`](../n-r/prepareUnitAxis.md) · [`removeUnit`](../n-r/removeUnit.md) · [`removeUnitSystem`](../n-r/removeUnitSystem.md) · [`separateUnits`](separateUnits.md)
<!-- END GENERATED -->

Return structured metadata about a unit.

## Details

- The result carries the canonical name, `baseDimension` (for example `FORCE`), the seven-component `dimensions` and exact `siDimensions` vectors, the multiplicative `scale` to SI base units including any prefix, the additive `offset`, the applied `prefix` and its factor, the `allowedPrefixes`, `aliases`, and the unit `systems` that designate it, plus the boolean flags `isBase`, `isBuiltIn`, `isAffine`, and `isLogarithmic`.
- Prefixed spellings resolve: `unitInfo('kPa')` reports the canonical unit `Pa` and the prefix factor `1000`.
- A non-string name, an empty name, or an unknown unit throws.

## Examples

### Basic Examples

```ts
unitInfo('N').baseDimension; // => "FORCE"
```

### Scope

```ts
unitInfo('km').prefix; // => "k"
unitInfo('km').prefixFactor; // => 1000
```

## See Also

[`getUnitDef`](../g-m/getUnitDef.md), [`findUnits`](../a-f/findUnits.md), and [`toUnitSystem`](toUnitSystem.md).
