# map

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
map(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
map(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Apply a callback to every entry of an array or matrix.

## Details

- `map(x, cb)` calls `cb(value, index, container)` entry by entry in row-major order and returns a container of the input's kind with the transformed entries.
- The callback may return any entry type; mixed types are allowed unless the container carries an explicit datatype.

## Examples

### Basic Examples

```ts
map([1, 2, 3], (v) => v * v); // => [1,4,9]
map(matrix([[1, 2]]), (v) => v + 1).toArray(); // => [[2,3]]
```

## See Also

[`forEach`](../d-h/forEach.md) visits without collecting, and [`mapSlices`](mapSlices.md) reduces whole slices instead.
