# plackettburman

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
plackettburman(numFactors: number): number[][]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md)
<!-- END GENERATED -->

Orthogonal Plackett-Burman screening design for `numFactors` factors.

## Details

- `N` is the smallest Hadamard multiple of 4 above `numFactors` (exact for all sizes to 47 and beyond); every column sums to 0 and any two columns are orthogonal (`X^T X = N I`).

## Examples

### Basic Examples

```ts
plackettburman(3).length; // => 4
plackettburman(3)[0]; // => [1, 1, -1]
```

## See Also

{quickscreen@experimental-design} wraps it with replicates and center points; {foldover@experimental-design} de-aliases it.
