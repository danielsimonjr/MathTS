# numericArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
numericArray(input: unknown, type: NumericArrayType = 'Real64', method: NumericArrayMethod = 'Check'): NumericArrayObject
```

**See Also:** [`exprHead`](../e-2/exprHead.md) · [`isNothing`](../i-1/isNothing.md) · [`isNumericArray`](../i-1/isNumericArray.md) · [`isSplice`](../i-1/isSplice.md) · [`isThreaded`](../i-1/isThreaded.md) · [`isUpTo`](../i-1/isUpTo.md) · [`list`](../l-3/list.md) · [`reap`](../r-1/reap.md)
<!-- END GENERATED -->

Typed numeric array wrapper (`NumericArray`) with a kind and shape.

## Details

- `values` — Values and optional type.
- Carries `kind`, `type`, `shape`, and `data`.

## Examples

### Basic Examples

```ts
isNumericArray(numericArray([1, 2])); // => true
```

## See Also

[[`list`](../l-3/list.md)](../l-3/list.md).
