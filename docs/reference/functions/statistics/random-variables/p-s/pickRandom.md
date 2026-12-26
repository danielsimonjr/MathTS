# pickRandom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-variables/random.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-variables/random.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pickRandom<T>(values: readonly T[], options: PickRandomOptions & { number: number; elementWise?: true; }): PickRandomLeaf<T>[]
pickRandom<T>(values: readonly T[], options: PickRandomOptions & { number?: undefined; elementWise?: true; }): PickRandomLeaf<T>
pickRandom(values: VectorMatrix, options: PickRandomOptions & { number: number; }): SampleMatrix
pickRandom(values: readonly unknown[] | VectorMatrix, options: PickRandomOptions): unknown
pickRandom<T>(values: readonly T[], weights?: PickWeights): PickRandomLeaf<T>
pickRandom<T>(values: readonly T[], count: number, weights?: PickWeights): PickRandomLeaf<T>[]
pickRandom<T>(values: readonly T[], weights: PickWeights, count: number): PickRandomLeaf<T>[]
pickRandom(values: VectorMatrix, weights?: PickWeights): unknown
pickRandom(values: VectorMatrix, count: number, weights?: PickWeights): SampleMatrix
pickRandom(values: VectorMatrix, weights: PickWeights, count: number): SampleMatrix
```

**See Also:** [`random`](random.md) · [`randomInt`](randomInt.md) · [`seedProbabilityRng`](seedProbabilityRng.md)
<!-- END GENERATED -->

Random elements of an array, uniform or weighted, with replacement.

## Details

- Signatures: `pickRandom(array)`, `pickRandom(array, n)`, `pickRandom(array, weights)`, `pickRandom(array, n, weights)` and a mathjs-style options object `{ number, weights, elementWise }`.
- A nested array or matrix is flattened before the draw, and nested weights give one weight per flattened entry, as mathjs does; drawing with replacement means one element can come out twice.
- The draw uses the shared seeded generator, re-seeded through `seedProbabilityRng`.

## Examples

### Basic Examples

```ts
seedProbabilityRng(2);
pickRandom([1, 2, 3, 4]); // => 3
pickRandom([1, 2, 3, 4], 2); // => [2, 2]
pickRandom([1, 2, 3, 4], { number: 2, weights: [1, 1, 9, 1] }); // => [3, 3]
```

## See Also

[`random`](random.md) draws numbers instead of elements; [`randsample`](../../matlab-simulation/m-s/randsample.md) weights without replacement; [`datasample`](../../matlab-procedures/a-t/datasample.md) samples rows of a sample.
