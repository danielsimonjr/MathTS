# isNothing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
isNothing(value: unknown): value is NothingToken
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNumericArray`](isNumericArray.md) · [`isSplice`](isSplice.md) · [`isThreaded`](isThreaded.md) · [`isUpTo`](isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md) · [`reap`](../r-1/reap.md)
<!-- END GENERATED -->

Whether a value is the `nothing` sentinel.

## Details

- [`value`](../../../core/types/t-v/value.md) — Value tested.

## Examples

### Basic Examples

```ts
isNothing(nothing); // => true
isNothing(1); // => false
```

## See Also

[[`splice`](../s-2/splice.md)](../s-2/splice.md) expands values.
