# unitReadingSearchSteps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/Unit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/Unit.ts)

**Surfaces:** package root

**Usage**

```ts
unitReadingSearchSteps(): number
```

<!-- END GENERATED -->

How many steps the unit reading search has done.

## Details

- `unitReadingSearchSteps()` returns the count of substring tests and factor visits the reading search of `Unit.readings` and `Unit.parse` has performed since module load.
- The count only goes up; it is a diagnostic surface for the combinatorial unit-factor search, whose guard skips tokens longer than 64 characters.
- A caller that parses a unit between two calls measures the search cost of that parse.

## Options

- None.

## Examples

### Basic Examples

```ts
const before = unitReadingSearchSteps();
getUnitRow('inch');
unitReadingSearchSteps() >= before; // => true
```

## See Also

[`getUnitRow`](../g-l/getUnitRow.md) reads the built-in table the search consumes, and `MAX_UNIT_STRING_LENGTH` bounds the unit text `Unit.parse` accepts.
