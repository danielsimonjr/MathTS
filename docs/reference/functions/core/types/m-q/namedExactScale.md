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

The exact value of a named scale.

## Details

- `namedExactScale(name)` reads one name of the `NAMED_SCALES` registry — the defining values the unit-table rows share (`inch`, `foot`, `lbf`, `astronomical_unit`, …) — as an exact rational.
- The result is parsed once through `readScaleExpression` and memoized; an unknown name returns `undefined`.
- A name may itself cite other names (`foot` says `12*inch`), and the parse resolves them recursively with no hand-rounded decimal anywhere.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(namedExactScale('inch')); // => '127/5000'
formatExactScale(namedExactScale('foot')); // => '381/1250'
```

### Properties & Relations

```ts
namedExactScale('nope') === undefined; // => true
```

## See Also

[`readUnitScale`](../r-u/readUnitScale.md) parses a full expression over the same registry, and [`getUnitRow`](../g-l/getUnitRow.md) names the registry each unit-table row cites.
