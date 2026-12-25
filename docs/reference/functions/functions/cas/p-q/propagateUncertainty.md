# propagateUncertainty

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/propagate-uncertainty.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/propagate-uncertainty.ts)

**Surfaces:** functions export

**Usage**

```ts
propagateUncertainty(expr: UncertaintyExpression, values: Readonly<Record<string, UncertaintyInput>>, sigmas?: Readonly<Record<string, number>>, options?: UncertaintyPropagationOptions): UncertaintyPropagationResult
```

**See Also:** [`computeUncertainty`](../c-1/computeUncertainty.md)
<!-- END GENERATED -->

The propagated uncertainty of a computation.

## Details

- `propagateUncertainty(expr, values, sigmas?, options?)` evaluates `f` and its gradient at the point `values` and propagates the independent `sigmas`: the result carries `value`, `sigma` and `partials`.
- `options` can carry a full covariance, a finite-difference step, or curvature probes.

## Examples

### Basic Examples

```ts
propagateUncertainty('x/y', { x: 4, y: 2 }, { x: 0.2, y: 0.1 }).sigma; // => 0.14142135623730953
```

### See Also

`[computeUncertainty](../c-1/computeUncertainty.md)`, `[vpa](../t-z/vpa.md)`, `[worksheet](../t-z/worksheet.md)`
