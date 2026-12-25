# randomFromDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/by-name.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/by-name.ts)

**Surfaces:** functions export

**Usage**

```ts
randomFromDist(dist: Distribution | string, ...args: RandomFunctionArg[]): NumericResult
```

**See Also:** [`distributionByName`](../b-h/distributionByName.md) · [`distributionNames`](../b-h/distributionNames.md) · [`icdf`](../i-q/icdf.md)
<!-- END GENERATED -->

Random numbers from a distribution object, or from a name with MATLAB parameters.

## Details

- `randomFromDist(dist, ...args)` or `randomFromDist(name, params..., size...)`; the size arguments, the column-major order and the random stream follow `rand` (the global stream of `rng`, or a `{ stream }` or `{ seed }` option).

## Examples

### Basic Examples

```ts
randomFromDist('Normal', 10, 2, 1, 3, { seed: 1 }); // => [[11.741106538679972, 11.760958197562998, 9.99707756483753]]
randomFromDist(normalDist(10, 2), [2, 2]).length; // => 2
```

## See Also

[`distributionByName`](../b-h/distributionByName.md) builds the object; [`rng`](../../random-generators/d-r/rng.md) seeds the stream.
