# RSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/rsolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/rsolve.ts)

**Surfaces:** functions export

**Usage**

```ts
RSolve(equations: string | readonly string[], func: string, variable: string = 'n', initialConditions?: Readonly<Record<number, number>>): RSolveResult
```

<!-- END GENERATED -->

Symbolic solutions of a linear recurrence.

## Details

- `RSolve(equations, func, variable?, initialConditions?)` returns `{ expression, characteristicRoots, evaluate(n) }`; `expression` gives the solution with the initial constants, and `evaluate` computes values.
- The equations are the recurrence, plus initial conditions as a list (`a(0) = 0`) or as the record form; the sequence name is `'a'`, `'a(n)'` or `'a[n]'`; the index defaults to `'n'`.
- It covers linear recurrences with constant coefficients, and inhomogeneous forcing terms through variation of parameters.
- Throws a TypeError when the arguments have invalid types, and an Error when the recurrence is nonlinear or cannot be solved.

## Examples

### Basic Examples

```ts
RSolve(['a(n+2) = a(n+1) + a(n)', 'a(0) = 0', 'a(1) = 1'], 'a', 'n').expression; // => '(1/sqrt(5))*((1 + sqrt(5))/2)^n + (-1/sqrt(5))*((1 - sqrt(5))/2)^n'
```

## See Also

[`RSolveValue`](RSolveValue.md), [`RecurrenceTable`](RecurrenceTable.md), [`LinearRecurrence`](../j-l/LinearRecurrence.md), [`DifferenceRootReduce`](../d-1/DifferenceRootReduce.md).
