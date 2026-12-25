# chunkPairTyped

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/numeric-kernels/chunk-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/numeric-kernels/chunk-typed.ts)

**Surfaces:** package root

**Usage**

```ts
chunkPairTyped<T extends Float64Array | Int32Array>(a: T, b: T, chunkSize: number): [T, T][]
```

**See Also:** [`chunkTyped`](chunkTyped.md)
<!-- END GENERATED -->

Splits two same-kind typed arrays into aligned `slice()` pairs.

## Details

- Each pair slices both operands over the same `[i, end)` range of `a`; pair lengths match, and the last pair may be short.
- Like [`chunkTyped`](chunkTyped.md), every piece owns its buffer, which the transfer path requires; the loops of `a` and `b` stay separate so a missed `b` slice cannot be hidden behind a shared loop body.
- `chunkSize` must be an integer of at least 1; anything else throws `RangeError('chunkSize')`.

## Examples

### Basic Examples

```ts
const pairs = chunkPairTyped(
  Float64Array.from([1, 2, 3, 4, 5]),
  Float64Array.from([10, 20, 30, 40, 50]),
  2
);
pairs.length; // => 3
Array.from(pairs[2][0]); // => [5]
Array.from(pairs[2][1]); // => [50]
```

## See Also

[`chunkTyped`](chunkTyped.md) splits one operand, and [`transferFloat64`](transferFloat64.md) marks buffers for zero-copy transfer.
