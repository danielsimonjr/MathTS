# namedExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
namedExactScale(name: string): ExactScale | undefined
```

**See Also:** [`getUnitPrefix`](../g-l/getUnitPrefix.md) · [`getUnitRow`](../g-l/getUnitRow.md) · [`readUnitScale`](../r-u/readUnitScale.md) · [`unitPrefixExactScale`](../r-u/unitPrefixExactScale.md) · [`unitRowExactOffset`](../r-u/unitRowExactOffset.md) · [`unitRowExactScale`](../r-u/unitRowExactScale.md) · [`unitRowValue`](../r-u/unitRowValue.md)
<!-- END GENERATED -->

The exact value of one name in the unit table’s named-scale registry.

## Details

- `NAMED_SCALES` holds each defining value as a scale expression (for example `inch: "0.0254"`, `foot: "12*inch"`, `standard_gravity: "9.80665"`); `namedExactScale(name)` reads that expression and returns the exact scale.
- A name that is not in the registry returns `undefined`.
- The result is memoized per name, so repeated calls reuse one scale object.

## Examples

### Basic Examples

```ts
formatExactScale(namedExactScale('inch')); // => "127/5000"
formatExactScale(namedExactScale('standard_gravity')); // => "196133/20000"
namedExactScale('furlong'); // => undefined
```

## See Also

[`readUnitScale`](../r-u/readUnitScale.md) reads any scale expression over these names., [`namedIrrationalScale`](namedIrrationalScale.md) builds a scale for a registered irrational instead., [`formatExactScale`](../a-f/formatExactScale.md) prints a scale as text..
