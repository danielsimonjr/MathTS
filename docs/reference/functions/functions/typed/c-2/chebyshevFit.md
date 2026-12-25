# chebyshevFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
chebyshevFit(a: number[], b: number[], degree: number): number[]
chebyshevFit(a: VectorMatrix, b: number[] | VectorMatrix, degree: number): OutputMatrix
chebyshevFit(a: number[], b: VectorMatrix, degree: number): OutputMatrix
```

**See Also:** [`cubicSpline`](../c-4/cubicSpline.md) · [`hermiteInterp`](../h-2/hermiteInterp.md) · [`lagrangeInterp`](../l-1/lagrangeInterp.md) · [`legendreFit`](../l-2/legendreFit.md) · [`linearInterp`](../l-3/linearInterp.md) · [`newtonInterp`](../n-1/newtonInterp.md) · [`pchipInterp`](../p-1/pchipInterp.md) · [`polyFit`](../p-2/polyFit.md)
<!-- END GENERATED -->

Least-squares Chebyshev-T series fit of a given degree to data.

## Details

- `xs`, `ys` — Sample abscissae and values.
- [`degree`](../d-1/degree.md) — Series degree; the result is `[c0, c1, ..., c_degree]` in the `T_k` basis.

## Examples

### Basic Examples

```ts
chebyshevFit([0, 0.5, 1], [1, 2, 3], 2); // => [1, 2, 0]
```

## See Also

[`legendreFit`](../l-2/legendreFit.md) fits the `P_k` basis, [[`chebval`](chebval.md)](chebval.md) in code style.
