# squeeze

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
squeeze(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
squeeze(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Remove the length-one axes of an array or matrix.

## Details

- `squeeze(x)` drops every axis of extent 1 and keeps the entries in row-major order; `[3, 1, 2]` shrinks to `[3, 2]`, and a matrix with no length-one axis returns unchanged.
- An array in gives an array out, a matrix in a matrix of the same storage.

## Examples

### Basic Examples

```ts
squeeze([[[1]], [[2]]]); // => [1,2]
squeeze(matrix([[[1], [2]]])).toArray(); // => [1,2]
```

## See Also

[`reshape`](../m-r/reshape.md) rebuilds a shape instead of collapsing axes, and [`flatten`](../d-h/flatten.md) removes every axis at once.
