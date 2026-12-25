# ArrayRules

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
ArrayRules<T = number>(array: PageArrayInput | readonly unknown[], defaultValue?: T, options?: ArrayRulesOptions): ArrayRulesResult<T>
```

**See Also:** [`ArrayDot`](ArrayDot.md) · [`ArrayExpand`](ArrayExpand.md) · [`ArrayFilter`](ArrayFilter.md) · [`ArrayResample`](ArrayResample.md) · [`ArraySimplify`](ArraySimplify.md) · [`ArraySymbol`](ArraySymbol.md) · [`Arrays`](Arrays.md) · [`ComponentExpand`](../c-1/ComponentExpand.md)
<!-- END GENERATED -->

List the index-value rules of the entries that differ from a default value.

## Details

- `ArrayRules(array, defaultValue?, options?)` walks the array in row-major (lexicographic) order and returns `{ rules, defaultValue, shape }`, where each rule holds the multi-index and value of one entry that differs from `defaultValue` (default `0`).
- The input may be a nested array, a `DenseMatrix`, or a `Tensor`; matrices convert through `toArray()`. The input must be rectangular.
- With `{ oneBased: true }`, indices come out 1-based instead of 0-based.

## Options

- `options.oneBased` — emit 1-based indices when `true` (default `false`).

## Examples

### Basic Examples

```ts
ArrayRules([
  [0, 5],
  [0, 0],
]).rules; // => [{ index: [0, 1], value: 5 }]
```

### Scope

```ts
ArrayRules(
  [
    [0, 5],
    [0, 0],
  ],
  5,
  { oneBased: true }
).rules; // => [{ index: [1, 1], value: 0 }, { index: [2, 1], value: 0 }, { index: [2, 2], value: 0 }]
```

## See Also

[`sparseEye`](../s-2/sparseEye.md), [`spdiags`](../s-2/spdiags.md), and the `SparseMatrix` constructor build sparse structures from positions and values.
