# sow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
sow<T>(value: T, tag?: unknown): T
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](../i-1/isNothing.md) · [`isNumericArray`](../i-1/isNumericArray.md) · [`isSplice`](../i-1/isSplice.md) · [`isThreaded`](../i-1/isThreaded.md) · [`isUpTo`](../i-1/isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md)
<!-- END GENERATED -->

Emit a value to be collected by the enclosing [`reap`](../r-1/reap.md).

## Details

- [`value`](../../../core/types/t-v/value.md) — Value collected by [`reap`](../r-1/reap.md).

## Examples

### Basic Examples

```ts
reap(() => {
  sow(1);
  sow(2);
}); // => [undefined, [[1, 2]]]
```

## See Also

[[`reap`](../r-1/reap.md)](../r-1/reap.md).
