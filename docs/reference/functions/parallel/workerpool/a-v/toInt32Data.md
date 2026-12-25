# toInt32Data

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/data-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/data-guards.ts)

**Surfaces:** package root

**Usage**

```ts
toInt32Data(op: string, x: unknown): Int32Array
```

**See Also:** [`assertArrayData`](assertArrayData.md) · [`toArrayData`](toArrayData.md) · [`toFloat64Data`](toFloat64Data.md)
<!-- END GENERATED -->

Reads a data argument of a worker-pool operation as an `Int32Array`.

## Details

- `toInt32Data(op, x)` passes an `Int32Array` through with no copy; a `number[]`, a `Float64Array` or another array-like object becomes a new `Int32Array` through `Int32Array.from`.
- A value that is not array-like throws one `TypeError` that names the operation: `bitAnd: expects an array of numbers, got a string`.
- The bitwise kernels of the pool (`bitAnd`, `bitOr`, `bitXor`, `bitNot` and the two shifts) read their operands through this guard, so an input keeps no fractional parts silently: `Int32Array.from` truncates toward zero.

## Examples

### Basic Examples

```ts
Array.from(toInt32Data('op', [7, -2])); // => [7, -2]
```

## See Also

[`toFloat64Data`](toFloat64Data.md) is the `Float64` form, and [`toArrayData`](toArrayData.md) produces a plain `Array`.
