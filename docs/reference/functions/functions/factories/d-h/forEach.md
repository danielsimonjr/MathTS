# forEach

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
forEach(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
forEach(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](erf.md)
<!-- END GENERATED -->

Visit every entry of an array or matrix with a callback.

## Details

- `forEach(x, cb)` calls `cb(value, index, matrix)` for every entry in row-major order; nothing is returned.
- The index argument carries the position, and for a matrix it is the index array of the entry, not the flat index.

## Examples

### Basic Examples

```ts
let total = 0;
forEach([1, 2, 3], (v) => {
  total += v;
});
total; // => 6
```

## See Also

[`map`](../m-r/map.md) collects the transformed entries, and [`filter`](filter.md) keeps a subset.
