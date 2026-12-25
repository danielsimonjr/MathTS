# dim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-definitions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-definitions.ts)

**Surfaces:** package root

**Usage**

```ts
dim(partial: Partial<Dimensions>): Dimensions
```

**See Also:** [`getUnitDef`](../g-l/getUnitDef.md)
<!-- END GENERATED -->

Build a `Dimensions` record from a partial spec.

## Details

- `dim(partial)` fills each missing field of the seven SI base dimensions — `length`, `mass`, `time`, `current`, `temperature`, `amount`, `luminosity` — with 0, so every field of the result is present.
- The result is the exact shape `Unit` reads its dimensional exponents from.

## Examples

### Basic Examples

```ts
dim({ length: 1 }); // => {"length":1,"mass":0,"time":0,"current":0,"temperature":0,"amount":0,"luminosity":0}
```

## See Also

[`fromSiDimensions`](fromSiDimensions.md) maps the other way, from SI dimensions to the unit vector., [`toSiDimensions`](../r-u/toSiDimensions.md) builds a `Dimensions` record from a unit exponent vector..
