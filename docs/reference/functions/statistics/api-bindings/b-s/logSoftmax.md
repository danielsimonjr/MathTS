# logSoftmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/sample-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/sample-reductions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logSoftmax(x: readonly number[] | Float64Array, axis?: number | null): number[]
logSoftmax(x: readonly SampleNestedNumberArray[] | VectorMatrix, axis?: number | null): SampleNestedNumberArray[]
```

<!-- END GENERATED -->

Log-softmax `x_i - logsumexp(x)` on 1D and ND inputs, with an optional axis.

## Details

- The snake_case name `log_softmax` is the same function object; this CamelCase spelling is its API-bindings alias.
- The result has the shape of `x`: a plain array, a `Float64Array`, a Matrix vector, or a nested ND array.
- The optional `axis` integer splits an ND input into slices along that axis and applies the 1D kernel to each slice; `null` means the whole flattened input. An out-of-bounds `axis` throws a `RangeError`, a non-integer `axis` a `TypeError`, and ragged nested input a `RangeError`.
- The kernel subtracts the row maximum before exponentiating, which is how the stable form `x_i - max(x) - log(Σ exp(x_j - max(x)))` avoids the overflow of `log(Σ exp(x_j))`.
- A row whose every entry is `-Infinity` returns `-Infinity` entries; a single `NaN` entry makes the whole row `NaN`.

## Examples

### Basic Examples

```ts
logSoftmax([1, 2, 3]); // => [-2.4076059644443806, -1.4076059644443806, -0.4076059644443806]
logSoftmax([1, 2, 3]).reduce((s, v) => s + Math.exp(v), 0); // => 1
```

### Two-Dimensional Input

```ts
logSoftmax([
  [1, 2],
  [3, 4],
]); // => [[-3.44018969856, -2.44018969856], [-1.44018969856, -0.440189698561]]
```

## See Also

The probability form `logSoftmax(x)[i] = log(softmax(x)[i])` — `softmax` is the same dispatcher under the probability transform, and `logsumexp` is the reduction the subtraction pivots on; both ship under their snake_case names.
