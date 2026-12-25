# flatten

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
flatten(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
flatten(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](erf.md)
<!-- END GENERATED -->

Flatten an array or matrix to a one-dimensional container.

## Details

- The entries come out in row-major traversal order; an array input gives an array, a matrix input a matrix.
- A scalar input stays as it is.

## Examples

### Basic Examples

```ts
flatten([
  [1, 2],
  [3, 4],
]); // => [1,2,3,4]
flatten(
  matrix([
    [1, 2],
    [3, 4],
  ])
).toArray(); // => [1,2,3,4]
```

## See Also

[`squeeze`](../s-t/squeeze.md) removes length-one axes instead of collapsing all of them, and [`reshape`](../m-r/reshape.md) restores a shape afterwards.
