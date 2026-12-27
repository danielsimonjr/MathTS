# isUpTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
isUpTo(value: unknown): value is UpToSpec
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](isNothing.md) · [`isNumericArray`](isNumericArray.md) · [`isSplice`](isSplice.md) · [`isThreaded`](isThreaded.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md) · [`reap`](../r-1/reap.md)
<!-- END GENERATED -->

Whether a value is the `upTo` pattern spec.

## Details

- [`value`](../../../core/types/s-v/value.md) — Value tested.

## Examples

### Basic Examples

```ts
isUpTo(upTo(2)); // => true
```

## See Also

[`upTo`](../u-v/upTo.md).
