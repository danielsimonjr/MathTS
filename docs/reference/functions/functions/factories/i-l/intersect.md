# intersect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
intersect(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
intersect(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](indexFn.md)
<!-- END GENERATED -->

Intersection of two lines in the plane.

## Details

- `intersect(p1, p2, q1, q2)` takes two points per line and returns their intersection point `[x, y]`, or `null` when the lines are parallel.
- A degenerate three-point call form also exists (the intersection of two line segments, or of a segment and a ray), which expects four numbers in the third argument; a shorter array throws `Array with 4 numbers expected as third argument`.

## Examples

### Basic Examples

```ts
intersect([0, 0], [1, 1], [0, 3], [1, 2]); // => [1.5,1.5]
intersect([0, 0], [1, 1], [0, 2], [2, 0]); // => [1,1]
intersect([0, 0], [1, 0], [0, 1], [1, 1]); // => null
```

## See Also

[`distance`](../d-h/distance.md) measures the separation when the lines happen not to cross.
