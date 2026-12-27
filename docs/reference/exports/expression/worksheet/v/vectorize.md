# vectorize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/worksheet/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/worksheet/operators.ts)

**Surfaces:** package root

**Usage**

```ts
vectorize<T, R>(fn: (...items: T[]) => R): (...args: unknown[]) => unknown
```

<!-- END GENERATED -->

Turn a function of single values into one that also takes arrays.

## Details

- `vectorize(fn)` pairs entries by position and broadcasts scalars. For instance, `hypot([3, 5], [4, 12])` pairs 3 with 4 and 5 with 12.
- Nested arrays are traversed recursively. At each level, arrays processed together must have the same length or a `RangeError` is thrown. A matrix is read through its array representation.
- Scalar arguments yield a scalar result. Passing a nonfunction to `vectorize` throws a `TypeError`.

## Examples

### Basic Examples

```ts
const hypot2 = vectorize((a, b) => Math.hypot(a, b));
hypot2([3, 5], [4, 12]); // => [5, 13]
hypot2([3, 0], 4); // => [5, 4]
```

### Scope

```ts
const plus = vectorize((x, y) => x + y);
plus(1, 2); // => 3
plus(
  [
    [1, 2],
    [3, 4],
  ],
  10
); // => [[11, 12], [13, 14]]
```

## See Also

[`isWorksheetNode`](../../node/e-w/isWorksheetNode.md) recognizes the worksheet constructs the operators of the same module carry.
