# AsymptoticSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/asymptotic-solve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/asymptotic-solve.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticSolve(equation: string, y: string | readonly [string, number | string], range: readonly [string, number | string, number], options: AsymptoticSolveOptions = {}): Array<Record<string, string>>
```

<!-- END GENERATED -->

Series of the solutions of an equation next to a point.

## Details

- `AsymptoticSolve(equation, y, [x, a, n], options?)` returns one record `{ y: series }` per solution of the equation in `x` and `y`, as a power series in `x - a` (in `1/x` at `Infinity`), up to the power `n` (0 to 100).
- For a polynomial equation with algebraic coefficients every solution is found, also at a branch point, where the exponents are fractions, and at a pole; a coefficient of degree 3 or more over the rationals is written as `Root([c0, c1, ...], k)`.
- `y` is the unknown name, or `[name, b]` for the solutions with `y -> b`; another equation, or one with parameters, needs a value for `y` and a derivative with respect to `y` that is not 0 there.
- `options.domain` is `'Complexes'` (default) or `'Reals'` to keep the solutions with real coefficients.
- A multiple solution, or solutions that agree up to this order, are listed once.

## Examples

### Basic Examples

```ts
AsymptoticSolve('y^2 = 1 + x', 'y', ['x', 0, 2]); // => [{ y: '-x^2/8 + x/2 + 1' }, { y: 'x^2/8 - x/2 - 1' }]
AsymptoticSolve('y^2 = x^3', 'y', ['x', 0, 2]); // => [{ y: 'x^(3/2)' }, { y: '-x^(3/2)' }]
```

### See Also

[`AsymptoticDSolveValue`](../a-1/AsymptoticDSolveValue.md) expands ODE solutions, [`Solve`](../s-1/Solve.md) solves algebraically, and [`Series`](../s-1/Series.md) expands expressions.
