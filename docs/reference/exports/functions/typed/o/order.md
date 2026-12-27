# order

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/sorting-sets/rows-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/sorting-sets/rows-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
order(v: SortableInput, options?: MathcadIndexOptions): number[]
```

**See Also:** [`csort`](../c-4/csort.md) · [`issorted`](../i-2/issorted.md) · [`issortedrows`](../i-2/issortedrows.md) · [`reverse`](../r-1/reverse.md) · [`rsort`](../r-2/rsort.md) · [`sortrows`](../s-2/sortrows.md)
<!-- END GENERATED -->

Return the permutation that sorts a vector in ascending order.

## Details

- Indices start at zero by default. Equal entries retain their original order, and `NaN` values come last. Use `{ origin: 1 }` to count from one.

## Examples

### Basic Examples

```ts
order([3, 1, 2]); // => [1, 2, 0]
```

### Options

With one-based indices, the two tied entries occupy positions two and three in the input.

```ts
order([4, 1, 1], { origin: 1 }); // => [2, 3, 1]
```

## See Also

[`sortArray`](../s-2/sortArray.md) sorts the values.
