# filter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
filter(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
filter(...args: unknown[]): unknown
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](erf.md)
<!-- END GENERATED -->

Filter the entries of an array or matrix with a predicate.

## Details

- `filter(x, pred)` keeps every entry for which the predicate returns a truthy value; the predicate may also be a `RegExp` for string entries.
- The result is a flat array of the kept entries in traversal order, from either an array or a matrix input.

## Examples

### Basic Examples

```ts
filter([1, 2, 3, 4], (x) => x % 2 === 0); // => [2,4]
```

## See Also

[`map`](../m-r/map.md) transforms every entry instead of dropping any, and [`forEach`](forEach.md) visits them for a side effect.
