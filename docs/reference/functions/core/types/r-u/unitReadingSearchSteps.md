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

- The counter grows with every step `Unit.readings` and `Unit.parse` spend searching for a spelling’s readings. It starts at module load and only goes up.
- It is a test and diagnostics hook, not a limit: a spelling that parses directly adds no step, and no threshold throws.

## Examples

### Basic Examples

```ts
typeof unitReadingSearchSteps(); // => "number"
unitReadingSearchSteps() >= 0; // => true
```
