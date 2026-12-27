# gatherBy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/grouping.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/grouping.ts)

**Surfaces:** functions export

**Usage**

```ts
gatherBy<T>(list: readonly T[], keyFn: (value: T, index: number) => unknown): T[][]
gatherBy<T>(list: readonly T[], keyFns: readonly ((value: T, index: number) => unknown)[]): unknown[]
gatherBy<T>(list: readonly T[], keyFn: ((value: T, index: number) => unknown) | readonly ((value: T, index: number) => unknown)[]): unknown[]
```

**See Also:** [`deleteDuplicatesBy`](../d-1/deleteDuplicatesBy.md) · [`groupBy`](groupBy.md) · [`listDeleteElements`](../l-3/listDeleteElements.md) · [`sequenceReplace`](../s-1/sequenceReplace.md) · [`sequenceSplit`](../s-1/sequenceSplit.md)
<!-- END GENERATED -->

Group elements whose key values run consecutively (Wolfram `GatherBy`).

## Details

- [`list`](../l-3/list.md) — Input array.
- `key` — Key function.

## Examples

### Basic Examples

```ts
gatherBy(['a', 'b'], (x) => x); // => [['a'], ['b']]
```

## See Also

[`groupBy`](groupBy.md) returns a Map.
