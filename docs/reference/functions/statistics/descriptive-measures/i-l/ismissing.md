# ismissing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/missing-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/missing-data.ts)

**Surfaces:** functions export

**Usage**

```ts
ismissing(data: readonly (readonly unknown[])[], indicators?: readonly unknown[]): boolean[][]
ismissing(data: readonly unknown[] | Float64Array, indicators?: readonly unknown[]): boolean[]
```

**See Also:** [`allbetween`](../a-c/allbetween.md) · [`anymissing`](../a-c/anymissing.md) · [`fillmissing`](../d-h/fillmissing.md) · [`fillmissing2`](../d-h/fillmissing2.md) · [`isbetween`](isbetween.md) · [`rmmissing`](../p-r/rmmissing.md) · [`standardizeMissing`](../s/standardizeMissing.md)
<!-- END GENERATED -->

Logical mask of missing entries (`ismissing` parity).

## Details

- Missing means NaN for numbers, `""` for strings, `null` and `undefined`, or an entry of `{ indicators }`.
- A scalar input returns a boolean; arrays return a matching-shape mask.

## Examples

### Basic Examples

```ts
ismissing([1, NaN, '', null]); // => [false, true, true, true]
```

## See Also

[`rmmissing`](../p-r/rmmissing.md) and [`fillmissing`](../d-h/fillmissing.md).
