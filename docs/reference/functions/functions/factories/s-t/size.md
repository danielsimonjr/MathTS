# size

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
size(x: unknown): number[]
size(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
size(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Shape of an array, matrix or scalar.

## Details

- Returns the extents as an array of numbers: a scalar is `[]`, a vector `[n]`, a matrix `[n, m]`.
- A matrix input returns a plain array; the size is always data, not a container.

## Examples

### Basic Examples

```ts
size([
  [1, 2, 3],
  [4, 5, 6],
]); // => [2,3]
size([1, 2, 3]); // => [3]
size(5); // => []
```

## See Also

[`count`](../a-c/count.md) multiplies the same extents to one number, and [`reshape`](../m-r/reshape.md) changes the shape.
