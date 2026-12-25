# isThreaded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
isThreaded(value: unknown): value is ThreadedValue
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](isNothing.md) · [`isNumericArray`](isNumericArray.md) · [`isSplice`](isSplice.md) · [`isUpTo`](isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md) · [`reap`](../r-1/reap.md)
<!-- END GENERATED -->

Whether a value is the [`threaded`](../t-1/threaded.md) sentinel wrapper.

## Details

- [`value`](../../../core/types/t-v/value.md) — Value tested.

## Examples

### Basic Examples

```ts
isThreaded(
  threaded([
    [1, 2],
    [3, 4],
  ])
); // => true
```

## See Also

[[`thread`](../t-1/thread.md)](../t-1/thread.md).
