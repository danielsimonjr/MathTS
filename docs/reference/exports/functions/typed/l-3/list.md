# list

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
list<T = unknown>(...items: readonly (T | NothingToken | SpliceValue<T>)[]): T[]
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](../i-1/isNothing.md) · [`isNumericArray`](../i-1/isNumericArray.md) · [`isSplice`](../i-1/isSplice.md) · [`isThreaded`](../i-1/isThreaded.md) · [`isUpTo`](../i-1/isUpTo.md) · [`numericArray`](../n-2/numericArray.md) · [`reap`](../r-1/reap.md)
<!-- END GENERATED -->

Explicit list constructor: wrap values in one list (Wolfram `List`).

## Details

- `...values` — The values; `list(1, 2)` gives `[1, 2]`.

## Examples

### Basic Examples

```ts
list([1, 2]); // => [[1, 2]]
```

## See Also

[`numericArray`](../n-2/numericArray.md).
