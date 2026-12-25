# sort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-07.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-07.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sort(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
sort(...args: unknown[]): unknown
```

<!-- END GENERATED -->

Sort the entries of an array or one-dimensional matrix.

## Details

- `sort(x)` orders ascending by the natural comparison; `sort(x, 'desc')` reverses, and a comparator function names the ordering for non-numeric entries.
- Returns a new array; the input is not reordered.

## Examples

### Basic Examples

```ts
sort([3, 1, 2]); // => [1,2,3]
sort([3, 1, 2], 'desc'); // => [3,2,1]
```

## See Also

[`partitionSelect`](../m-r/partitionSelect.md) reads only the k-th order statistic, and the ranked extremes under `functions/statistics` fix one end of the same problem.
