# pad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/padding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/padding.ts)

**Surfaces:** functions export

**Usage**

```ts
pad(array: ArrayManipulationInput, padWidth: number | readonly number[] | readonly (readonly [number, number])[] | readonly (readonly number[])[] | NumericTypedArray, modeOrOptions?: ArrayPadMode | ArrayPadFunc | ArrayPadOptions, extraOptions?: ArrayPadOptions): ArrayManipulationOutput
```

**See Also:** [`paddata`](paddata.md) · [`resizeArray`](../r-1/resizeArray.md) · [`trimZeros`](../t-2/trimZeros.md) · [`trimdata`](../t-2/trimdata.md)
<!-- END GENERATED -->

Pad an array with the NumPy [`pad`](pad.md) modes (`constant`, `edge`, `reflect`, and the other NumPy modes).

## Details

- [`array`](../a-1/array.md) — Array to pad.
- `padWidth` — Per-axis pad counts, or one count applied to both sides of every axis.
- The default mode fills with zeros; the options carry the other NumPy modes.

## Examples

### Basic Examples

```ts
pad([1, 2], 1); // => [0, 1, 2, 0]
```

## See Also

[`paddata`](paddata.md) grows to a target length, [`trimZeros`](../t-2/trimZeros.md) trims zero bands.
