# threaded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
threaded<T>(value: T, level?: number): ThreadedValue<T>
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](../i-1/isNothing.md) · [`isNumericArray`](../i-1/isNumericArray.md) · [`isSplice`](../i-1/isSplice.md) · [`isThreaded`](../i-1/isThreaded.md) · [`isUpTo`](../i-1/isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md)
<!-- END GENERATED -->

Wrap a matrix so list operations thread over it (Wolfram `Threaded`).

## Details

- [`list`](../l-3/list.md) — Value that threads as one operand.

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

[[`thread`](thread.md)](thread.md).
