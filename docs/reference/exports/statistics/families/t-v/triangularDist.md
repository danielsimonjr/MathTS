# triangularDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/triangular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/triangular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
triangularDist(a: number, c: number, b: number): Distribution
```

<!-- END GENERATED -->

Triangular distribution on `[a, b]` with mode `c`.

## Details

- The bounds and mode must satisfy `a <= c <= b` with `a < b`, otherwise the constructor throws.
- The density rises linearly to `c` and falls linearly after it.
- The mean is `(a + c + b)/3`; the excess kurtosis is always `-0.6`.

## Examples

### Basic Examples

```ts
triangularDist(0, 4, 6).mean; // => 3.3333333333333335
triangularDist(0, 4, 6).pdf(4); // => 0.3333333333333333
triangularDist(0, 4, 6).cdf(4); // => 0.6666666666666667
```

### Scope

```ts
triangularDist(0, 4, 6).variance; // => 1.5555555555555556
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`trapezoidalDist`](../t-v/trapezoidalDist.md), [`pertDist`](../p-q/pertDist.md), and [`betaDist`](../a-b/betaDist.md).
