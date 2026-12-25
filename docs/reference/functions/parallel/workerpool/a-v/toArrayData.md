# toArrayData

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/data-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/data-guards.ts)

**Surfaces:** package root

**Usage**

```ts
toArrayData<T = unknown>(op: string, x: unknown): T[]
```

**See Also:** [`assertArrayData`](assertArrayData.md) · [`toFloat64Data`](toFloat64Data.md) · [`toInt32Data`](toInt32Data.md)
<!-- END GENERATED -->

Reads a data argument of a worker-pool operation as a plain Array.

## Details

- `toArrayData(op, x)` passes an `Array` through with no copy, and converts a typed array or another array-like object (an object whose `length` is a non-negative integer) into a new plain `Array`.
- A value that is not array-like throws one `TypeError` that names the operation: `mean: expects an array, got a number`.
- The `map` and `filter` paths of the pool call this guard, so those results are a plain `Array` on the inline path and the worker path alike.

## Examples

### Basic Examples

```ts
toArrayData('op', [3, 1, 4]); // => [3, 1, 4]
```

## See Also

[`assertArrayData`](assertArrayData.md) checks without converting, and [`toFloat64Data`](toFloat64Data.md) and [`toInt32Data`](toInt32Data.md) convert into typed arrays.
