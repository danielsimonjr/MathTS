# splice

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
splice<T>(items: readonly T[]): SpliceValue<T>
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](../i-1/isNothing.md) · [`isNumericArray`](../i-1/isNumericArray.md) · [`isSplice`](../i-1/isSplice.md) · [`isThreaded`](../i-1/isThreaded.md) · [`isUpTo`](../i-1/isUpTo.md) · [`list`](../l-3/list.md) · [`numericArray`](../n-2/numericArray.md)
<!-- END GENERATED -->

Wrap a list so it expands inline where a list is built (Wolfram `Splice`).

## Details

- [`list`](../l-3/list.md) — Elements to expand.

## Examples

### Basic Examples

```ts
isSplice(splice([1])); // => true
```

## See Also

[`isNothing`](../i-1/isNothing.md) removes parts.
