# isolate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/equation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/equation-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
isolate(equation: string, target: string, options: { all: true }): string[]
isolate(equation: string, target: string, options?: { all?: false }): string
isolate(equation: string, target: string, options: IsolateOptions = {}): string | string[]
```

**See Also:** [`equationsToMatrix`](../e/equationsToMatrix.md) · [`findDecoupledBlocks`](../f-2/findDecoupledBlocks.md) · [`finverse`](../f-2/finverse.md) · [`poles`](../p-q/poles.md) · [`symLinsolve`](../s-2/symLinsolve.md)
<!-- END GENERATED -->

Isolate a variable in an equation.

## Details

- `isolate(equation, variable)` solves the equation for the variable and returns the equation with the variable alone on one side.

## Examples

### Basic Examples

```ts
isolate('x^2 - 2 = 0', 'x'); // => 'x = sqrt(2)'
isolate('2*x + 3 = 7', 'x'); // => 'x = 2'
```

## See Also

[`solve`](../s-1/solve-2.md), [`Solve`](../s-1/Solve.md), [`finverse`](../f-2/finverse.md)
