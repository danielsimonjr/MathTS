# NMaxValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/global-maximum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/global-maximum.ts)

**Surfaces:** functions export

**Usage**

```ts
NMaxValue(f: (x: number[]) => number, box: OptimizerBounds, options: GlobalMaximumOptions = {}): number
```

**See Also:** [`NArgMax`](NArgMax.md)
<!-- END GENERATED -->

Global maximum of a function on a box (Wolfram `NMaxValue`).

## Details

- `NMaxValue(f, box, options?)` maximizes the objective over the finite box by differential evolution followed by a local polish, returning the largest value found; `options` carries constraints, `seed`, `maxIter` and `tol`.
- A random search alone can miss a narrow peak; the evolution-plus-polish pairing is the guard, and a non-finite bound or `lo >= hi` throws.
- [`NArgMax`](NArgMax.md) returns the point instead of the value.

## Examples

### Basic Examples

The sine peak inside `[0, 3]` is exactly 1:

```ts
NMaxValue(([x]) => Math.sin(x), [[0, 3]]); // => 1
```

## See Also

[`NArgMax`](NArgMax.md) reports the point, and the SciPy-named solvers [`fminCg`](../f-1/fminCg.md), [`fminunc`](../f-2/fminunc.md) minimize instead.
