# concat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
concat(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
concat(...args: unknown[]): unknown
```

**See Also:** [`csAmd`](csAmd.md) · [`csCounts`](csCounts.md) · [`csSqr`](csSqr.md) · [`csSymperm`](csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md) · [`lsolveAll`](../i-l/lsolveAll.md)

<!-- END GENERATED -->

Concatenate two or more arrays, matrices or strings.

## Details

- `concat(A, B, ...)` joins the operands along the **last** dimension by default; a trailing number argument gives the zero-based dimension to join along instead. `concat(A, B, 0)` stacks vertically, and the default for two `2×1` columns joins them side by side.
- The non-dimension axes of every operand must match, otherwise the call throws a `DimensionError`.
- A `number` in the dimension position is also a legal operand, so `concat('hello', ' ', 'world')` returns `'hello world'`.
- The allocation size of the result is asserted before the work happens, so a shape mismatch fails before any copy.

## Examples

### Basic Examples

```ts
concat([[1], [2]], [[3], [4]]); // => [[1,3],[2,4]]
concat([[1], [2]], [[3], [4]], 0); // => [[1],[2],[3],[4]]
concat([[1], [2]], [[3], [4]], 1); // => [[1,3],[2,4]]
```

## See Also

[`resize`](../m-r/resize.md) changes the shape of one value, and [`subset`](../s-t/subset.md) reads back part of a joined result.
