# dsolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/matlab-dsolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/matlab-dsolve.ts)

**Surfaces:** functions export

**Usage**

```ts
dsolve(equations: string | readonly string[], conditions?: string | readonly string[], options?: DsolveOptions): DSolveResult
dsolve(equations: string | readonly string[], options: DsolveOptions): DSolveResult
dsolve(equations: string | readonly string[], conditions?: string | readonly string[] | DsolveOptions, options?: DsolveOptions): DSolveResult
```

<!-- END GENERATED -->

Exact solutions of ordinary differential equations (MATLAB name).

## Details

- `dsolve(equations, options?)` solves the equations and returns `{ solutions, implicit, constants, order, method }`, where `solutions` holds one record per solution.
- `options.variable` names the independent variable.
- The methods cover the same classes as `DSolve`.

## Examples

### Basic Examples

```ts
dsolve("y' = -y", { variable: 't' }).solutions; // => [{ y: 'C1*exp(-t)' }]
```

## See Also

[`DSolve`](../d-1/DSolve.md), [`DSolveValue`](../d-1/DSolveValue.md), [`odeToVectorField`](../n-o/odeToVectorField.md).
