# vec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/part-specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/part-specs.ts)

**Surfaces:** functions export

**Usage**

```ts
vec(start: number, stop: number): number[]
vec(start: number, step: number, stop: number): number[]
vec<T>(A: readonly (readonly T[])[]): T[]
vec<T>(x: readonly T[]): T[]
```

**See Also:** [`NonThreadable`](../n-o/NonThreadable.md) · [`Span`](../s-1/Span.md) · [`isNonThreadable`](../i-j/isNonThreadable.md) · [`vhlookup`](vhlookup.md)
<!-- END GENERATED -->

Vectorize a list, flatten a matrix, or build a numeric range.

## Details

- `vec(start, stop)` and `vec(start, step, stop)` build the list `start, start+step, ...` reaching `stop` inclusively when the step points at it (a missing sign flips the step to head toward `stop`).
- `vec(list)` copies a 1-D list and `vec(matrix)` column-major-flattens a 2-D one (the transpose-flat).

## Options

- None.

## Examples

### Basic Examples

```ts
vec(1, 5); // => [1, 2, 3, 4, 5]
```

### Scope

```ts
vec([
  [1, 2],
  [3, 4],
]); // => [1, 3, 2, 4]
```

```ts
vec(1, 2, 9); // => [1, 3, 5, 7, 9]
```

## See Also

[`Span`](../s-1/Span.md) slices existing lists, and [`range`](../../../functions/factories/m-r/range.md)-style helpers in `functions` count steps differently.
