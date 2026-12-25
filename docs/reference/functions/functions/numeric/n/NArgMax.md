# NArgMax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/global-maximum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/global-maximum.ts)

**Surfaces:** functions export

**Usage**

```ts
NArgMax(f: (x: number[]) => number, box: OptimizerBounds, options: GlobalMaximumOptions = {}): number[]
```

**See Also:** [`NMaxValue`](NMaxValue.md)
<!-- END GENERATED -->

Point of the global maximum on a box (Wolfram `NArgMax`).

## Details

- `NArgMax(f, box, options?)` runs the [`NMaxValue`](NMaxValue.md) global search and returns the maximizing point, one coordinate per box dimension; the same constraints, `seed`, `maxIter` and `tol` shape the run.

## Examples

### Basic Examples

The sine peaks at `pi/2` inside `[0, 3]`:

```ts
NArgMax(([x]) => Math.sin(x), [[0, 3]]); // => [1.5707963267934457]
```

## See Also

[`NMaxValue`](NMaxValue.md) answers with the value, and the local searches polish from a given start.
