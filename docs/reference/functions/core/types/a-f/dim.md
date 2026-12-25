# dim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-definitions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-definitions.ts)

**Surfaces:** package root

**Usage**

```ts
dim(partial: Partial<Dimensions>): Dimensions
```

**See Also:** [`getUnitDef`](../g-m/getUnitDef.md)
<!-- END GENERATED -->

Build a Dimensions record from a partial spec.

## Details

- `dim(partial)` fills every missing field of the seven base dimensions (`length`, `mass`, `time`, `current`, `temperature`, `amount`, `luminosity`) with `0`.
- `dim({ length: 1 })` is the dimension vector of length; `dim({})` is the dimensionless vector.
- The result is the record the `Unit` methods read; `DIMENSIONLESS` is the frozen all-zero value.

## Options

- None.

## Examples

### Basic Examples

```ts
dim({ length: 1 }); // => { length: 1, mass: 0, time: 0, current: 0, temperature: 0, amount: 0, luminosity: 0 }
```

### Properties & Relations

```ts
dim({ mass: 2 }).mass; // => 2
```

## See Also

[`fromSiDimensions`](fromSiDimensions.md) maps a record onto the length-10 `Unit` vector, and [`toSiDimensions`](../s-v/toSiDimensions.md) maps it back.
