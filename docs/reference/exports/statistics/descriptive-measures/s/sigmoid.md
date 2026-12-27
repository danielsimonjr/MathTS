# sigmoid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/cumulative-and-log-domain.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/cumulative-and-log-domain.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sigmoid(x: number): number
sigmoid<T extends readonly NumericTree[]>(x: T): MappedNumbers<T>
sigmoid(x: VectorMatrix): NumericMatrix
```

**See Also:** [`clamp`](../_-c/clamp.md)
<!-- END GENERATED -->

Logistic sigmoid of a number or collection: `1 / (1 + exp(−x))`.

## Details

- Applies element-wise over nested arrays and matrices.
- Every entry must be a finite number.

## Examples

### Basic Examples

```ts
sigmoid(0); // => 0.5
sigmoid(2); // => 0.8807970779778823
```

## See Also

[`normalize`](../m-o/normalize.md) rescales by other statistics.
