# isbetween

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/missing-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/missing-data.ts)

**Surfaces:** functions export

**Usage**

```ts
isbetween(x: number, lower: number, upper: number, intervalType?: IntervalType): boolean
isbetween(x: NumericVec, lower: number | NumericVec, upper: number | NumericVec, intervalType?: IntervalType): boolean[]
isbetween(x: readonly (readonly number[])[], lower: number | readonly (readonly number[])[], upper: number | readonly (readonly number[])[], intervalType?: IntervalType): boolean[][]
```

**See Also:** [`allbetween`](../a-c/allbetween.md) · [`anymissing`](../a-c/anymissing.md) · [`fillmissing`](../d-h/fillmissing.md) · [`fillmissing2`](../d-h/fillmissing2.md) · [`ismissing`](ismissing.md) · [`rmmissing`](../p-r/rmmissing.md) · [`standardizeMissing`](../s/standardizeMissing.md)
<!-- END GENERATED -->

Per-element test of membership in an interval (`isbetween` parity).

## Details

- Bounds accept scalars or matching-shape arrays; `intervalType` selects inclusion (`'closed'` default, plus `'open'`, `'openleft'`, `'openright'`).
- A scalar `x` returns a boolean; an array returns a matching-shape mask.

## Examples

### Basic Examples

```ts
isbetween([1, 2, 3], 2, 3); // => [false, true, true]
```

## See Also

[`allbetween`](../a-c/allbetween.md) reduces the mask to one boolean.
