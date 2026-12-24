# allbetween

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/missing-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/missing-data.ts)

**Surfaces:** functions export

**Usage**

```ts
allbetween(x: number | NumericVec | readonly (readonly number[])[], lower: number | NumericVec | readonly (readonly number[])[], upper: number | NumericVec | readonly (readonly number[])[], intervalType?: IntervalType): boolean
```

**See Also:** [`anymissing`](anymissing.md) · [`fillmissing`](../d-h/fillmissing.md) · [`fillmissing2`](../d-h/fillmissing2.md) · [`isbetween`](../i-l/isbetween.md) · [`ismissing`](../i-l/ismissing.md) · [`rmmissing`](../p-r/rmmissing.md) · [`standardizeMissing`](../s/standardizeMissing.md)
<!-- END GENERATED -->

Test whether every element lies in a closed interval (`allbetween` parity).

## Details

- Bounds accept scalars or matching-shape arrays; `intervalType` selects inclusion (`'closed'` default, plus `'open'`, `'openleft'`, `'openright'`).
- An empty input returns `true`, like MATLAB `all([])`.

## Examples

### Basic Examples

```ts
allbetween([1, 2, 3], 1, 3); // => true
allbetween([1, 2, 3], 2, 3); // => false
```

## See Also

[`isbetween`](../i-l/isbetween.md) returns the per-element mask.
