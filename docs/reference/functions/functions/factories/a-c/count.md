# count

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
count(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
count(...args: unknown[]): unknown
```

**See Also:** [`det`](../d-h/det.md) · [`diag`](../d-h/diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](../m-r/matrixFromColumns.md) · [`matrixFromFunction`](../m-r/matrixFromFunction.md) · [`matrixFromRows`](../m-r/matrixFromRows.md) · [`ones`](../m-r/ones.md)
<!-- END GENERATED -->

Count the number of elements of an array, matrix or string.

## Details

- An array or a matrix returns the product of its shape, so every element counts whether or not it is zero; a string returns its text length.
- This is the plain element counter of the factory layer. A test-function count (`count(x, fn)`) is not a signature of this factory and throws with `Too many arguments`.

## Examples

### Basic Examples

```ts
count([
  [0, 1],
  [2, 0],
]); // => 4
count(
  matrix([
    [1, 0],
    [0, 1],
  ])
); // => 4
count('hello'); // => 5
```

## See Also

[`size`](../s-t/size.md) reads the whole shape at once, and [`forEach`](../d-h/forEach.md) visits the same elements instead of counting them.
