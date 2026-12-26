# solveExact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/solver.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/solver.ts)

**Surfaces:** functions export

**Usage**

```ts
solveExact(equation: unknown, varName: string, options: SolveExactOptions = {}): ExactSolution
```

**See Also:** [`implicitDiff`](../i-1/implicitDiff.md) · [`solve`](solve-2.md) · [`summation`](../s-2/summation.md) · [`symbolicProduct`](../s-3/symbolicProduct.md) · [`toRadicals`](../t-z/toRadicals-2.md)
<!-- END GENERATED -->

The principal exact roots of a periodic equation.

## Details

- `solveExact(equation, variable, options?)` returns `{ roots, period }`: the principal roots as exact texts and the period of the solution family as text or `null`; `options.radicals: true` also runs the general exact solver (polynomials with a radical form, functions of the variable, sums of sines and cosines, `lambertW`).

## Examples

### Basic Examples

```ts
solveExact('sin(x) = 1/2', 'x').period; // => '2*pi'
```

## See Also

[`solve`](solve-2.md), [`Solve`](Solve.md), [`ToRadicals`](../t-z/ToRadicals.md)
