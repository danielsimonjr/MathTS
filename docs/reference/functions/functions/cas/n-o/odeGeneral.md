# odeGeneral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
odeGeneral(ode: string, y: string, x: string, x0: f64, y0: f64, xEnd: f64, steps?: number): Array<{ x: f64; y: f64 }>
odeGeneral(ode: string | readonly string[], y?: string, x?: string): DSolveResult
odeGeneral(ode: string | readonly string[], y: string = 'y', x: string = 'x', x0?: f64, y0?: f64, xEnd?: f64, steps: number = 100): Array<{ x: f64; y: f64 }> | DSolveResult
```

**See Also:** [`asymptotic`](../a-2/asymptotic.md) · [`curl`](../c-2/curl.md) · [`groebnerBasis`](../g-h/groebnerBasis-2.md) · [`minimalPolynomial`](../m/minimalPolynomial.md) · [`piecewise`](../p-q/piecewise.md)
<!-- END GENERATED -->

The solution points of a first-order scalar equation.

## Details

- `odeGeneral(f, y, x, x0, y0, xEnd, steps?)` integrates `y' = f(x, y)` from `x0` with value `y0` to `xEnd` and returns the points `{ x, y }`; `steps` defaults to 100, and a second-order start takes `[y0, dy0]`.

## Examples

### Basic Examples

```ts
odeGeneral('-y', 'y', 't', 0, 1, 1).length; // => 101
```

## See Also

[`odeFunction`](odeFunction.md), [`NDSolveValue`](NDSolveValue.md), [`solveRecurrence`](../s-1/solveRecurrence.md).
