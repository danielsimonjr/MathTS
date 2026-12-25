# unitRowExactScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
unitRowExactScale(name: string): ExactScale | undefined
```

**See Also:** [`getUnitPrefix`](../g-l/getUnitPrefix.md) · [`getUnitRow`](../g-l/getUnitRow.md) · [`namedExactScale`](../m-q/namedExactScale.md) · [`readUnitScale`](readUnitScale.md) · [`unitPrefixExactScale`](unitPrefixExactScale.md) · [`unitRowExactOffset`](unitRowExactOffset.md) · [`unitRowValue`](unitRowValue.md)
<!-- END GENERATED -->

The exact scale of a built-in unit name or alias, without a prefix.

## Details

- `unitRowExactScale(name)` reads the unit-table row of `name` (aliases included: `feet` names the `foot` row) and evaluates its scale expression exactly.
- The result is undefined for an unknown name; the scale carries no prefix.

## Examples

### Basic Examples

```ts
formatExactScale(unitRowExactScale('inch')); // => "127/5000"
formatExactScale(unitRowExactScale('feet')); // => "381/1250"
unitRowExactScale('fortnight'); // => undefined
```
