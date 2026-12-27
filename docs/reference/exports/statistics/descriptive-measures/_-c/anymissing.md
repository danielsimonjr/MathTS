# anymissing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/missing-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/missing-data.ts)

**Surfaces:** functions export

**Usage**

```ts
anymissing(data: readonly unknown[] | Float64Array | readonly (readonly unknown[])[], indicators?: readonly unknown[]): boolean
```

**See Also:** [`allbetween`](allbetween.md) · [`fillmissing`](../d-h/fillmissing.md) · [`fillmissing2`](../d-h/fillmissing2.md) · [`isbetween`](../i-l/isbetween.md) · [`ismissing`](../i-l/ismissing.md) · [`rmmissing`](../p-r/rmmissing.md) · [`standardizeMissing`](../s/standardizeMissing.md)
<!-- END GENERATED -->

Test whether at least one element of an array is missing (`anymissing` parity).

## Details

- Missing means NaN, `""`, `null`, `undefined`, or an entry of `{ indicators }`.
- An empty input returns `false`.

## Examples

### Basic Examples

```ts
anymissing([1, NaN, 3]); // => true
anymissing([1, 2, 3]); // => false
```

## See Also

[`ismissing`](../i-l/ismissing.md) gives the per-element mask.
