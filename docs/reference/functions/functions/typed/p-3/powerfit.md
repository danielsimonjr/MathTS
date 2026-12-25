# powerfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/curve-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/curve-fitting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
powerfit(a: number[], b: number[]): number[]
powerfit(a: VectorMatrix, b: number[] | VectorMatrix): OutputMatrix
powerfit(a: number[], b: VectorMatrix): OutputMatrix
```

**See Also:** [`curvefit`](../c-4/curvefit.md) · [`expfit`](../e-1/expfit.md) · [`logfit`](../l-4/logfit.md)
<!-- END GENERATED -->

Power-law fit `y = a * x^b`.

## Details

- `xs`, `ys` — Sample data.

## Examples

### Basic Examples

```ts
powerfit([1, 2], [1, 4]); // => [1, 2]
```

## See Also

[[`expfit`](../e-1/expfit.md)](../e-1/expfit.md).
