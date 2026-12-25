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

Reads a data argument as a `Float64Array`.

## Details

- A `Float64Array` passes through with no copy. Any other array-like (a `number[]`, an `Int32Array`) becomes a new `Float64Array` with `Float64Array.from`. Anything else throws `TypeError` with the message `<op>: expects an array of numbers, got a <type>`, where `op` is the caller-supplied method name.
- The pool methods run this guard before chunking, so a non-typed-array argument fails the same way on the inline path and on the worker path.
- [`toInt32Data`](toInt32Data.md) and [`toArrayData`](toArrayData.md) are the `Int32Array` and plain-`Array` forms of the same guard.

## Examples

### Basic Examples

```ts
Array.from(toFloat64Data('sum', [1, 2, 3])); // => [1, 2, 3]
Array.from(toFloat64Data('sum', new Int32Array([1, 2]))); // => [1, 2]
```

A non-array argument (a string, a number) throws `TypeError: sum: expects an array of numbers, got a string` — see the Details bullet.

## See Also

[`toInt32Data`](toInt32Data.md) reads an `Int32Array`, and [`assertArrayData`](assertArrayData.md) checks without a copy.
