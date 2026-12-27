# clamp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/cumulative-and-log-domain.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/cumulative-and-log-domain.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
clamp(x: number, lo: number, hi: number): number
clamp<T extends readonly NumericTree[]>(x: T, lo: number, hi: number): MappedNumbers<T>
clamp(x: VectorMatrix, lo: number, hi: number): NumericMatrix
```

**See Also:** [`sigmoid`](../s/sigmoid.md)
<!-- END GENERATED -->

Clamp a value into `[min, max]`.

## Details

- Number inputs clamp; NaN passes through unclamped.
- Accepts nested arrays and matrices element-wise.

## Examples

### Basic Examples

```ts
clamp(5, 0, 3); // => 3
clamp(-1, 0, 3); // => 0
clamp([2, 5, -1], 0, 3); // => [2, 3, 0]
```

## See Also

[`normalize`](../m-o/normalize.md) rescales rather than clamps.
