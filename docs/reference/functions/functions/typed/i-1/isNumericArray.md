# isNumericArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
isNumericArray(value: unknown): value is NumericArrayObject
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](isNothing.md) · [`isSplice`](isSplice.md) · [`isThreaded`](isThreaded.md) · [`isUpTo`](isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md) · [`reap`](../r-1/reap.md)
<!-- END GENERATED -->

Whether a value is a `NumericArray` wrapper.

## Details

- [`value`](../../../core/types/s-v/value.md) — Value tested.

## Examples

### Basic Examples

```ts
isNumericArray(numericArray([1, 2])); // => true
```

## See Also

[`numericArray`](../n-2/numericArray.md) builds one.
