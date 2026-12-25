# valueIndices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/labeling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/labeling.ts)

**Surfaces:** functions export

**Usage**

```ts
valueIndices(input: NDImage, options: ValueIndicesOptions = {}): Map<number, number[][]>
```

**See Also:** [`findObjects`](../f/findObjects.md) · [`labeledComprehension`](../k-l/labeledComprehension.md) · [`ndLabel`](../n-q/ndLabel.md) · [`sumLabels`](sumLabels.md)
<!-- END GENERATED -->

Coordinates of every pixel value in a label array (Wolfram `valueIndices` analogue).

## Details

- `valueIndices(input, options?)` returns a `Map` from each integer value of `input` to the list of per-axis coordinate tuples where it holds; `options.ignoreValue` skips one value (no key for it).
- Non-integer values throw; an empty key list means the value never occurs.

## Examples

### Basic Examples

Three distinct values, one key each.

```ts
valueIndices([
  [1, 2],
  [1, 0],
]).size; // => 3
```

## See Also

[`ndLabel`](../n-q/ndLabel.md) numbers components instead of reading raw values.
