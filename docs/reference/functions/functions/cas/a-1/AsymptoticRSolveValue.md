# AsymptoticRSolveValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/recurrence-equations/asymptotic-recurrence.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/recurrence-equations/asymptotic-recurrence.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticRSolveValue(equation: string, func: string, range: readonly [string, number, number]): string
```

<!-- END GENERATED -->

Asymptotic expansions of the solutions of a linear recurrence.

## Details

- `AsymptoticRSolveValue(equation, func, [index, Infinity, order])` expands the solutions of a linear homogeneous recurrence with polynomial coefficients for large `n`; the expansion point must be `Infinity` and `order` an integer from 0 to 12.
- Each solution has the form `gamma(n)^m*L^n*exp(...)*n^t*(1 + c1/n + ...)`; the constants `C1, C2, ...` belong to one solution each.
- Start values cannot fix the constants of an expansion, because the values of a sequence for small `n` do not give the constants of its expansion in closed form.
- Throws a RangeError for a nonlinear or inhomogeneous equation, for start values, and when two solutions differ only by a factor `log(n)`.

## Examples

### Basic Examples

```ts
AsymptoticRSolveValue('(n+1)*a(n+1) = (4*n+2)*a(n)', 'a', ['n', Infinity, 2]); // => 'C1*(-1/(8*n) + 1/(128*n^2) + 1)*2^(2*n)/sqrt(n)'
```

### See Also

[`AsymptoticSolve`](../a-1/AsymptoticSolve.md) expands algebraic solutions, and [`RSolveValue`](../r/RSolveValue.md) solves recurrences exactly.
