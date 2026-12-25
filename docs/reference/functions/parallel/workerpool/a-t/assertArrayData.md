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

Checks that a data argument is array-like, with no copy.

## Details

- The check accepts an object whose `length` is a non-negative integer — the accept and reject set of `assertArrayLike` in core. A non-object (a `number`, a string, `null`) fails the typeof check.
- This is the length-only guard: use it where the code reads only `length`, or where a later call normalizes the data. [`parallelCount`](../../operations/p-1/parallelCount.md) reads the length of its input before a predicate is known.
- A failure throws `TypeError` with the message `<op>: expects an array, got a <type>`.

## Examples

### Basic Examples

```ts
assertArrayData('count', [1, 2, 3]); // => undefined
```

The call returns `undefined` when the argument passes.

## See Also

[`toArrayData`](toArrayData.md) also copies non-array input into a plain array, and [`parallelCount`](../../operations/p-1/parallelCount.md) reads its input length through this guard.
