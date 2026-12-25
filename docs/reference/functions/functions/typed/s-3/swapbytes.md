# swapbytes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
swapbytes<T extends AnyNumericTypedArray>(x: T): T
swapbytes(x: bigint, dtype?: 'int64' | 'uint64'): bigint
swapbytes(x: number, dtype?: SwapBytesDType): number
swapbytes(x: ArrayOpsInput, dtype?: SwapBytesDType): AnyNumericTypedArray | NestedValues<number | bigint>
swapbytes(x: ArrayOpsInput, dtype?: SwapBytesDType): AnyNumericTypedArray | NestedValues<number | bigint>
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](../i-2/iscolumn.md) · [`iscomplex`](../i-2/iscomplex.md) · [`iscomplexobj`](../i-2/iscomplexobj.md) · [`isempty`](../i-2/isempty.md) · [`ismatrix`](../i-2/ismatrix.md) · [`isneginf`](../i-2/isneginf.md)
<!-- END GENERATED -->

Byte-swap a numeric scalar or array by a named dtype.

## Details

- `x` — Scalar or array input.
- `dtype` — `'int8'`, `'uint8'`, `'int16'`, `'uint16'`, `'int32'`, `'uint32'`, `'float32'`, `'float64'`.

## Examples

### Basic Examples

```ts
swapbytes(1, 'int16'); // => 256
```

## See Also

[`numericArray`](../n-2/numericArray.md) (Wolfram lists).
