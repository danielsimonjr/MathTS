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

Reads a data argument as a plain `Array`.

## Details

- An `Array` passes through with no copy. A typed array or another array-like becomes a new `Array` with `Array.from`, so `map` and `filter` give a plain Array on every path.
- The array-likeness test is the one of `assertArrayLike` in core (an object whose `length` is a non-negative integer); a non-array argument throws `TypeError` with the message `<op>: expects an array, got a <type>`.
- [`toFloat64Data`](toFloat64Data.md) and [`toInt32Data`](toInt32Data.md) are the typed-array forms of the same guard.

## Examples

### Basic Examples

```ts
toArrayData('op', [4, 5]); // => [4, 5]
Array.from(toArrayData('op', new Float64Array([1, 2]))); // => [1, 2]
```

## See Also

[`toFloat64Data`](toFloat64Data.md) converts to a `Float64Array`, and [`parallelMap`](../../operations/p-1/parallelMap.md) reads its input through this guard.
