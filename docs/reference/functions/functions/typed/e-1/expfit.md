# expfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/curve-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/curve-fitting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
expfit(a: number[], b: number[]): number[]
expfit(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
expfit(a: number[], b: VectorMatrix): OutputMatrix
expfit(xs: readonly number[], ys: readonly number[], options: readonly number[] | ExpfitOptions): number[]
```

**See Also:** [`curvefit`](../c-4/curvefit.md) · [`logfit`](../l-4/logfit.md) · [`powerfit`](../p-3/powerfit.md)
<!-- END GENERATED -->

Exponential fit `y = a * exp(b*x)`, with an optional additive offset.

## Details

- `xs`, `ys` — Sample data.
- `options` — `{ offset: true }` fits `y = a*exp(b*x) + c` and returns `[a, b, c]`.

## Examples

### Basic Examples

```ts
expfit([0, 1, 2, 3], [3, 2, 1.5, 1.25], { offset: true }); // => [2.0000000000000004, -0.6931471805599451, 0.9999999999999997]
```

## See Also

[[`logfit`](../l-4/logfit.md)](../l-4/logfit.md) and [[`powerfit`](../p-3/powerfit.md)](../p-3/powerfit.md).
