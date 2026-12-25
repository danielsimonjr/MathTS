# arrayComponents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/image-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/image-values.ts)

**Surfaces:** functions export

**Usage**

```ts
arrayComponents(array: readonly ArrayElement[], level: number = Infinity, rules: readonly (readonly [ArrayElement, number])[] = []): ComponentArray
```

**See Also:** [`colorRules`](../c/colorRules.md) · [`darker`](../d-e/darker.md) · [`image`](../i-1/image.md) · [`imageAdd`](../i-1/imageAdd.md) · [`imageApply`](../i-1/imageApply.md) · [`imageApplyIndexed`](../i-1/imageApplyIndexed.md) · [`imageClip`](../i-1/imageClip.md) · [`imageMultiply`](../i-2/imageMultiply.md)
<!-- END GENERATED -->

Numbers the distinct elements of an array (Wolfram `ArrayComponents`).

## Details

- `arrayComponents(array, level?, rules?)` replaces each distinct element with its first-appearance integer; `level` chooses the element depth (`Infinity` default: the innermost scalars, `1`: whole subarrays), and `rules` fixes labels for chosen elements.

## Examples

### Basic Examples

Four letters, three distinct.

```ts
arrayComponents([
  ['a', 'b'],
  ['b', 'c'],
]); // => [[1,2],[2,3]]
```

### Options

At level 1 the two distinct rows label.

```ts
arrayComponents(
  [
    [1, 2],
    [1, 2],
    [3, 3],
  ],
  1
); // => [1,1,2]
```

## See Also

[`colorRules`](../c/colorRules.md) colours the same labels.
