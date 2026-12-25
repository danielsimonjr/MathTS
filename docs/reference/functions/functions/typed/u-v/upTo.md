# upTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
upTo(count: number): UpToSpec
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](../i-1/isNothing.md) · [`isNumericArray`](../i-1/isNumericArray.md) · [`isSplice`](../i-1/isSplice.md) · [`isThreaded`](../i-1/isThreaded.md) · [`isUpTo`](../i-1/isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md)
<!-- END GENERATED -->

Cap a pattern match at `n` elements (Wolfram `UpTo`).

## Details

- `n` — Maximum element count.

## Examples

### Basic Examples

```ts
isUpTo(upTo(2)); // => true
```

## See Also

[`blankSequence`](../b-2/blankSequence.md).
