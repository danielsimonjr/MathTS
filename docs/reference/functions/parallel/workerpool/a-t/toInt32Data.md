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

Reads a data argument as an `Int32Array`.

## Details

- An `Int32Array` passes through with no copy. Any other array-like becomes a new `Int32Array` with `Int32Array.from`, which converts through `ToInt32`: the fractional part is truncated and values outside the 32-bit signed range wrap. A non-array argument throws `TypeError` with the message `<op>: expects an array of numbers, got a <type>`.
- The pool methods run this guard before chunking, so the inline path and the worker path fail the same way.
- [`toFloat64Data`](toFloat64Data.md) and [`toArrayData`](toArrayData.md) are the `Float64Array` and plain-`Array` forms of the same guard.

## Examples

### Basic Examples

```ts
Array.from(toInt32Data('sum', [1, 2, 3])); // => [1, 2, 3]
Array.from(toInt32Data('sum', new Float64Array([1.5, 2.5]))); // => [1, 2]
```

## See Also

[`toFloat64Data`](toFloat64Data.md) reads a `Float64Array`, and [`assertArrayData`](assertArrayData.md) checks without a copy.
