# findShortestTour

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/discrete-algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/discrete-algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
findShortestTour(input: readonly number[] | readonly (readonly number[])[], options?: ShortestTourOptions): ShortestTourResult
```

**See Also:** [`axiomaticTheory`](../a-b/axiomaticTheory.md) · [`clusteringTree`](../c-e/clusteringTree.md) · [`findEquationalProof`](findEquationalProof.md) · [`generateSymmetricKey`](generateSymmetricKey.md) · [`substitutionSystem`](../s-u/substitutionSystem.md)
<!-- END GENERATED -->

Find a shortest closed tour through a set of points or a distance matrix.

## Details

- `findShortestTour(points)` returns `{ length, tour, exact }`; the tour starts and ends at vertex 0 and visits every point once.
- It uses exact Held–Karp dynamic programming for at most 16 points by default and a nearest-neighbor plus 2-opt heuristic above that.
- A distance matrix can be supplied with `{ isDistanceMatrix: true }`; empty input gives an empty tour and one point gives `[0]`.

## Examples

### Basic Examples

```ts
findShortestTour([
  [0, 0],
  [3, 4],
  [0, 3],
]).length; // => 11.16227766016838
findShortestTour([
  [0, 0],
  [3, 4],
  [0, 3],
]).tour; // => [0, 2, 1, 0]
```

### Scope

```ts
findShortestTour([]); // => {"length":0,"tour":[],"exact":true}
findShortestTour([[3, 4]]); // => {"length":0,"tour":[0],"exact":true}
```

## See Also

[`clusteringTree`](../c-e/clusteringTree.md) for point-set structure and [`hammingDistance`](../h-m/hammingDistance.md) for a different distance between sequences.
