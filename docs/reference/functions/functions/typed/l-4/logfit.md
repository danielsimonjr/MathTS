# logfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/curve-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/curve-fitting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logfit(a: number[], b: number[]): number[]
logfit(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
logfit(a: number[], b: VectorMatrix): OutputMatrix
logfit(xs: readonly number[], ys: readonly number[], options: readonly number[] | LogfitOptions): number[]
```

**See Also:** [`curvefit`](../c-4/curvefit.md) · [`expfit`](../e-1/expfit.md) · [`powerfit`](../p-3/powerfit.md)
<!-- END GENERATED -->

Logarithmic fit `y = a*ln(x) + b`, or with `{ shift: true }` the Mathcad `y = a*ln(x + b) + c`.

## Details

- `xs`, `ys` — Sample data.
- `options` — `{ shift: true }` fits the shifted three-parameter form.

## Examples

### Basic Examples

```ts
logfit([0, 1, 3, 7], [1, 3, 5, 7], { shift: true }); // => [2.885390081777927, 1, 0.9999999999999999]
```

## See Also

[[`expfit`](../e-1/expfit.md)](../e-1/expfit.md).
