# ndLabel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-label/labeling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-label/labeling.ts)

**Surfaces:** functions export

**Usage**

```ts
ndLabel(input: NDImage, structure?: NDImage): LabelResult
```

**See Also:** [`findObjects`](../f/findObjects.md) · [`labeledComprehension`](../k-l/labeledComprehension.md) · [`sumLabels`](../s-v/sumLabels.md) · [`valueIndices`](../s-v/valueIndices.md)
<!-- END GENERATED -->

Labels the connected components of a binary N-D array (SciPy `label` parity).

## Details

- `ndLabel(input, structure?)` returns `{ labels, count }` where `labels` numbers each nonzero component `1..count` and 0 elsewhere; the `structure` element (default the plus cross) selects the connectivity.

## Examples

### Basic Examples

Two columns become two components.

```ts
ndLabel([
  [1, 0, 2],
  [1, 0, 2],
]); // => {"labels":[[1,0,2],[1,0,2]],"count":2}
```

## See Also

[`findObjects`](../f/findObjects.md) boxes each component, and [`valueIndices`](../s-v/valueIndices.md) collects the coordinates of every label.
