# Wronskian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/wronskian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/wronskian.ts)

**Surfaces:** functions export

**Usage**

```ts
Wronskian(funcs: ReadonlyArray<string | ParsedNode>, variable: string, options?: WronskianOptions & { at?: undefined }): string
Wronskian(funcs: ReadonlyArray<string | ParsedNode>, variable: string, atOrOptions: number | (WronskianOptions & { at: number })): number
Wronskian(funcs: ReadonlyArray<(x: number) => number>, x0: number, options?: WronskianOptions): number
Wronskian(funcs: ReadonlyArray<string | ParsedNode | ((x: number) => number)>, variableOrX0: string | number, atOrOptions?: number | WronskianOptions): string | number
```

<!-- END GENERATED -->

The Wronskian determinant of functions.

## Details

- `Wronskian(funcs, variable, options?)` computes the determinant of the derivatives `f_1, f_1', ..., f_n^(n-1)` for the symbolic functions; it is not 0 exactly when they are independent.
- `Wronskian(funcs, variable, { at: x0 })` evaluates the exact symbolic derivative matrix at `x0` and returns a number; `Wronskian(funcs, x0)` with numeric callable functions returns the numeric determinant at `x0`.

## Examples

### Basic Examples

```ts
Wronskian(['sin(x)', 'cos(x)'], 'x'); // => '-1'
Wronskian(['1', 'x', 'x^2'], 'x'); // => '2'
Wronskian(['exp(x)', 'exp(2*x)'], 'x'); // => 'exp(x)*exp(2 * x)'
```

### Scope

```ts
Wronskian(['exp(x)', 'exp(2*x)'], 'x', { at: 0.5 }); // => 4.4816890703380645
```

## See Also

[`DifferentialRootReduce`](../d-1/DifferentialRootReduce.md), [`DSolve`](../d-1/DSolve.md), [`D`](../d-1/D.md).
