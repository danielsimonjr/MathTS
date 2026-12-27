# exprHead

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
exprHead(expr: unknown): string
```

**See Also:** [`isNothing`](../i-1/isNothing.md) · [`isNumericArray`](../i-1/isNumericArray.md) · [`isSplice`](../i-1/isSplice.md) · [`isThreaded`](../i-1/isThreaded.md) · [`isUpTo`](../i-1/isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md) · [`reap`](../r-1/reap.md)
<!-- END GENERATED -->

Head name of an expression value.

## Details

- `expr` — Any value; numbers report their numeric head, arrays `List`.

## Examples

### Basic Examples

```ts
exprHead(1); // => 'Integer'
```

## See Also

[`isNumericArray`](../i-1/isNumericArray.md).
