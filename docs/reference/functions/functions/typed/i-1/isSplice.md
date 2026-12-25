# isSplice

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
isSplice(value: unknown): value is SpliceValue
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](isNothing.md) · [`isNumericArray`](isNumericArray.md) · [`isThreaded`](isThreaded.md) · [`isUpTo`](isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md) · [`reap`](../r-1/reap.md)
<!-- END GENERATED -->

Whether a value is the [`splice`](../s-2/splice.md) sentinel wrapper.

## Details

- [`value`](../../../core/types/t-v/value.md) — Value tested.

## Examples

### Basic Examples

```ts
isSplice(splice([1])); // => true
```

## See Also

[[`splice`](../s-2/splice.md)](../s-2/splice.md).
