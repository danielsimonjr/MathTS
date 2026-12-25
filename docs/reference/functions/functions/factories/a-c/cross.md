# cross

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cross(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
cross(...args: unknown[]): unknown
```

**See Also:** [`column`](column.md) · [`csChol`](csChol.md) · [`csLu`](csLu.md) · [`csSpsolve`](csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md) · [`intersect`](../i-l/intersect.md)
<!-- END GENERATED -->

Cross product of two three-component vectors.

## Details

- Both vectors must hold exactly three entries; a two-component pair throws `RangeError` and states the measured sizes.
- An array in gives an array out; a matrix in gives the result in the matrix storage of the input.
- The function is a typed dispatch (`any, any`), so the same rule holds for every supported container.

## Examples

### Basic Examples

```ts
cross([1, 0, 0], [0, 1, 0]); // => [0,0,1]
cross(matrix([[1], [0], [0]]), matrix([[0], [1], [0]])).toArray(); // => [[0,0,1]]
```

## See Also

[`dotMultiply`](../d-h/dotMultiply.md) multiplies entrywise, and [`column`](column.md) extracts a vector from a matrix.
