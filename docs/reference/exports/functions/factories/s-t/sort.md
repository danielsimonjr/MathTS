# sort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-07.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-07.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
sort(Array)
sort(Matrix)
sort(Array, function)
sort(Matrix, function)
sort(Array, string)
sort(Matrix, string)
```

<!-- END GENERATED -->

Sort the entries of an array or one-dimensional matrix.

## Details

- `sort(x)` sorts in ascending order. Use `sort(x, 'desc')` for descending order or pass a comparator to define the ordering.
- Sorting a plain array changes its entries in place. Pass a copy such as `[...x]` to keep the original order.

## Examples

### Basic Examples

```ts
sort([3, 1, 2]); // => [1,2,3]
sort([3, 1, 2], 'desc'); // => [3,2,1]
```

### Options

Order a copy by distance from zero.

```ts
const readings = [-4, 2, -1];
sort([...readings], (a, b) => Math.abs(a) - Math.abs(b)); // => [-1, 2, -4]
readings; // => [-4, 2, -1]
```

### Possible Issues

```ts
const values = [3, 1, 2];
const result = sort(values);
result === values; // => true
values; // => [1, 2, 3]
```

## See Also

[`partitionSelect`](../m-r/partitionSelect.md) reads only the k-th order statistic, and the ranked extremes under `functions/statistics` fix one end of the same problem.
