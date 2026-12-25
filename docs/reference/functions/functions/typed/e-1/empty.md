# empty

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/fills.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/fills.ts)

**Surfaces:** functions export

**Usage**

```ts
empty(shape: number | readonly number[]): NestedValues<number>
```

**See Also:** [`emptyLike`](emptyLike.md) · [`full`](../f-2/full.md) · [`fullLike`](../f-2/fullLike.md) · [`onesLike`](../o/onesLike.md) · [`zerosLike`](../w-z/zerosLike.md)
<!-- END GENERATED -->

New nested array of a given shape, deterministically zero-filled.

## Details

- `shape` — Rectangular shape list.
- JavaScript exposes no uninitialized memory, so `numpy.empty` semantics become zeros.

## Examples

### Basic Examples

```ts
empty([1, 3]); // => [[0, 0, 0]]
```

## See Also

[[`full`](../f-2/full.md)](../f-2/full.md) fills a chosen value instead, [`emptyLike`](emptyLike.md) reads the shape from another array.
