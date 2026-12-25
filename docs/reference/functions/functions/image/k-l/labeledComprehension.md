# labeledComprehension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/labeling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/labeling.ts)

**Surfaces:** functions export

**Usage**

```ts
labeledComprehension(input: NDImage, labels: NDImage | null, index: number | null, func: (values: number[], positions?: number[]) => number, defaultValue?: number, passPositions?: boolean): number
labeledComprehension(input: NDImage, labels: NDImage | null, index: readonly number[], func: (values: number[], positions?: number[]) => number, defaultValue?: number, passPositions?: boolean): number[]
labeledComprehension(input: NDImage, labels: NDImage | null, index: number | readonly number[] | null, func: (values: number[], positions?: number[]) => number, defaultValue: number = 0, passPositions: boolean = false): number | number[]
```

**See Also:** [`findObjects`](../f/findObjects.md) · [`ndLabel`](../n-q/ndLabel.md) · [`sumLabels`](../s-v/sumLabels.md) · [`valueIndices`](../s-v/valueIndices.md)
<!-- END GENERATED -->

Applies a function to each labeled region (SciPy `labeled_comprehension` parity).

## Details

- `labeledComprehension(input, labels, index, func, default?, passPositions?)` calls `func(values)` on the input values of each requested label and returns one result per index (a number for a scalar index, an array for a list); a `null` index runs over all labels.
- `default` fills labels with no pixels (default `0`); `passPositions: true` adds the flat positions as a second argument; a non-function `func` throws.

## Examples

### Basic Examples

Mean value of label 1.

```ts
labeledComprehension(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 1],
    [2, 2],
  ],
  [1],
  function (v) {
    return (
      v.reduce(function (a, b) {
        return a + b;
      }, 0) / v.length
    );
  }
); // => [1.5]
```

## See Also

[`sumLabels`](../s-v/sumLabels.md) is the summation special case, and [`labeledMean`](labeledMean.md) is the statistics surface.
