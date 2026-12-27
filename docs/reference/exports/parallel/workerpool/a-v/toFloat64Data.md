# toFloat64Data

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/data-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/data-guards.ts)

**Surfaces:** package root

**Usage**

```ts
toFloat64Data(op: string, x: unknown): Float64Array
```

**See Also:** [`assertArrayData`](assertArrayData.md) · [`toArrayData`](toArrayData.md) · [`toInt32Data`](toInt32Data.md)
<!-- END GENERATED -->

Reads a data argument of a worker-pool operation as a `Float64Array`.

## Details

- `toFloat64Data(op, x)` passes a `Float64Array` through with no copy; a `number[]`, an `Int32Array` or another array-like object becomes a new `Float64Array` through `Float64Array.from`.
- A value that is not array-like throws one `TypeError` that names the operation: `sum: expects an array of numbers, got a string`.
- The numeric paths of the pool call the guard on entry, so the worker kernels always read the element type they expect and never the bytes of another view.

## Examples

### Basic Examples

```ts
Array.from(toFloat64Data('op', [1.5, 2.5])); // => [1.5, 2.5]
Array.from(toFloat64Data('op', new Float64Array([4, 5]))); // => [4, 5]
```

## See Also

[`toInt32Data`](toInt32Data.md) is the `Int32` form, [`toArrayData`](toArrayData.md) produces a plain `Array`, and [`assertArrayData`](assertArrayData.md) checks without converting.
