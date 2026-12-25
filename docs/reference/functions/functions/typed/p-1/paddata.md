# paddata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/padding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/padding.ts)

**Surfaces:** functions export

**Usage**

```ts
paddata(a: ArrayManipulationInput, m: number | readonly number[] | NumericTypedArray, options?: PaddataOptions): ArrayManipulationOutput
```

**See Also:** [`pad`](pad.md) · [`resizeArray`](../r-1/resizeArray.md) · [`trimZeros`](../t-2/trimZeros.md) · [`trimdata`](../t-2/trimdata.md)
<!-- END GENERATED -->

Grow an array to a target length with MATLAB [`paddata`](paddata.md) semantics, filling with zeros by default.

## Details

- `A` — Array to grow.
- `m` — Target length along the chosen dimension.
- `options` — `{ pattern, side, dimension }` in the MATLAB sense; `side` is `'trailing'` (default), `'leading'`, or `'both'`.

## Examples

### Basic Examples

```ts
paddata([1, 2], 4); // => [1, 2, 0, 0]
```

## See Also

[[`trimdata`](../t-2/trimdata.md)](../t-2/trimdata.md) shrinks, [[`pad`](pad.md)](pad.md) uses the NumPy modes.
