# gaussHypergeometricDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/gauss-hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/gauss-hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussHypergeometricDist(a: number, b: number, c: number, z: number, loc?: number, scale?: number): Distribution
```

<!-- END GENERATED -->

Gauss hypergeometric distribution on `[0, 1]`.

## Details

- The shapes `a > 0` and `b > 0`, exponent `c` real, and coefficient `z > -1`.
- The density is proportional to `x^(a-1) (1-x)^(b-1) (1 + z x)^(-c)`.
- With `c = 0` it is a beta law.

## Examples

### Basic Examples

```ts
gaussHypergeometricDist(2, 3, 0, 1).mean; // => 0.4
gaussHypergeometricDist(2, 3, 0, 1).variance; // => 0.04
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`kumaraswamyDist`](../k-l/kumaraswamyDist.md), [`arcsineDist`](../a-b/arcsineDist.md), and [`powerFunctionDist`](../p-q/powerFunctionDist.md).
