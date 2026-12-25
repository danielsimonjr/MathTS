# resizeArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/padding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/padding.ts)

**Surfaces:** functions export

**Usage**

```ts
resizeArray(a: ArrayManipulationInput, newShape: number | readonly number[] | NumericTypedArray, options?: ResizeArrayOptions): ArrayManipulationOutput
```

**See Also:** [`pad`](../p-1/pad.md) · [`paddata`](../p-1/paddata.md) · [`trimZeros`](../t-2/trimZeros.md) · [`trimdata`](../t-2/trimdata.md)
<!-- END GENERATED -->

Resize an array with NumPy's cyclic-repeat semantics by default, or MATLAB `Pattern`/`Side` padding with options.

## Details

- `a` — Array to resize.
- `newShape` — Target shape.
- Without options the row-major element sequence repeats cyclically to fill the target; empty non-zero target shapes fill with `0`.
- With `{ fillValue, pattern, side, dimension }` options, growth uses [`paddata`](../p-1/paddata.md) and shrinkage uses [`trimdata`](../t-2/trimdata.md); the mathjs-compatible `resize` stays untouched.

## Examples

### Basic Examples

```ts
resizeArray([1, 2, 3], [4]); // => [1, 2, 3, 1]
```

## See Also

[[`paddata`](../p-1/paddata.md)](../p-1/paddata.md) and [[`trimdata`](../t-2/trimdata.md)](../t-2/trimdata.md) handle the MATLAB option forms.
