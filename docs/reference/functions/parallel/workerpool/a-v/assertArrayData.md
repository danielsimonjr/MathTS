# assertArrayData

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/data-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/data-guards.ts)

**Surfaces:** package root

**Usage**

```ts
assertArrayData(op: string, x: unknown): void
```

**See Also:** [`toArrayData`](toArrayData.md) · [`toFloat64Data`](toFloat64Data.md) · [`toInt32Data`](toInt32Data.md)
<!-- END GENERATED -->

Checks that a data argument of a worker-pool operation is array-like.

## Details

- `assertArrayData(op, x)` accepts any object whose `length` is a non-negative integer: a `number[]`, a `Float64Array`, an `Int32Array` or any other array-like object passes, while a `string`, a number or `null` is rejected (a `string` has an integer `length`, but it is not an object).
- A rejected argument throws one `TypeError` that names the operation: `sum: expects an array, got a string`.
- The guard copies nothing and reads nothing but `length`. Use it when the caller reads only the length, or when a later call normalizes the data.
- The same guard runs on the inline path and the worker path, so one call gives the same answer on both.

## Examples

### Basic Examples

```ts
assertArrayData('sum', [1, 2]); // => undefined
```

### Possible Issues

Passing a string raises an error that names the operation.

```ts
let message;
try {
  assertArrayData('sum', 'oops');
} catch (e) {
  message = e.message;
}
message; // => 'sum: expects an array, got a string'
```

## See Also

[`toArrayData`](toArrayData.md), [`toFloat64Data`](toFloat64Data.md) and [`toInt32Data`](toInt32Data.md) convert and check in one step.
