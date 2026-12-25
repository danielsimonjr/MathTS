# isinteger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/dtype.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/dtype.ts)

**Surfaces:** package root

**Usage**

```ts
isinteger(x: unknown): boolean
```

**See Also:** [`allfinite`](../a-f/allfinite.md) · [`anynan`](../a-f/anynan.md) · [`bool`](../a-f/bool.md) · [`canCast`](../a-f/canCast.md) · [`cast`](../a-f/cast.md) · [`clongdouble`](../a-f/clongdouble.md) · [`commonType`](../a-f/commonType.md) · [`complex128`](../a-f/complex128.md)
<!-- END GENERATED -->

Test whether a value has an integer class or dtype.

## Details

- `tensor.isinteger(x)` returns `true` for integer `Tensor`s (`'int8'` through `'int64'`, `'uint8'` through `'uint64'`), integer `TypedArray`s, and `bigint` values.
- `tensor.isinteger(5)` returns `false`, because a JS `number` is IEEE-754 double precision; only a typed integer class counts (MATLAB `isinteger` rule). Value-based integrality is the `core` predicate `isInteger(5)`, which returns `true`.

## Examples

### Basic Examples

```ts
tensor.isinteger(tensor.int32([1])); // => true
tensor.isinteger(5); // => false
tensor.isinteger(5n); // => true
tensor.isinteger(tensor.float64([1])); // => false
```

## See Also

[`isfloat`](isfloat.md) is the floating-point counterpart, and [`iinfo`](iinfo.md) reports the bounds of an integer dtype.
