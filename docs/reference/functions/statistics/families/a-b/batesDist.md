# batesDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/uniform-means.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/uniform-means.ts)

**Surfaces:** functions export

**Usage**

```ts
batesDist(n: number, a?: number, b?: number): Distribution
```

<!-- END GENERATED -->

Bates distribution: the mean of `n` independent uniform variates on `[a, b]`.

## Details

- `n` is an integer from 1 to 1000; `b > a`.
- The variance is `(b-a)^2/(12 n)`.
- `batesDist(2)` is the triangular law.

## Examples

### Basic Examples

```ts
batesDist(2).pdf(0.5); // => 2
batesDist(2).mean; // => 0.5
batesDist(2).variance; // => 0.041666666666666664
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`uniformSumDist`](../t-v/uniformSumDist.md), [`triangularDist`](../t-v/triangularDist.md), and [`normalDist`](../n-o/normalDist.md).
