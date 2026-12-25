# Normalize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/vector-fields/symbolic-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/vector-fields/symbolic-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
Normalize(v: number): number
Normalize(v: readonly number[], norm?: (v: number[]) => number): number[]
Normalize(v: readonly SymInput[]): string[]
Normalize(v: number | readonly SymInput[], norm?: (v: number[]) => number): number | number[] | string[]
```

**See Also:** [`ArcCurvature`](../a-1/ArcCurvature.md) · [`hessian`](../g-h/hessian.md) · [`potential`](../p-q/potential.md) · [`vectorPotential`](../t-z/vectorPotential.md)
<!-- END GENERATED -->

A vector divided by its norm.

## Details

- `Normalize(v)` divides a vector by its Euclidean norm; numbers give numbers, expressions give expressions, and the zero vector comes back unchanged.
- `Normalize(v, norm)` divides by a custom norm, a function of the vector, such as the max norm.
- Throws a TypeError when an entry is neither a number nor an expression, or the norm gives no number.

## Examples

### Basic Examples

```ts
Normalize([3, 4]); // => [0.6, 0.8]
Normalize(['a', 'b']); // => ['a / sqrt(a^2 + b^2)', 'b / sqrt(a^2 + b^2)']
```

## See Also

[`ArcCurvature`](../a-1/ArcCurvature.md), [`vectorPotential`](../t-z/vectorPotential.md), [`potential`](../p-q/potential.md).
