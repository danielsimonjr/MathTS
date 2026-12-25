# Reduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/function-properties/reduce-conditions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/function-properties/reduce-conditions.ts)

**Surfaces:** functions export

**Usage**

```ts
Reduce(statements: string | readonly string[], variable: string, options: SymbolicReduceOptions = {}): string
```

<!-- END GENERATED -->

The real solution set of equations and inequalities in one variable.

## Details

- `Reduce(statements, variable, options?)` returns the solution set as text: the borders (roots of the two sides, poles, steps and domain borders) are exact, the sign of each statement is tested at every border and between them, and a value where a side is not real does not solve the statement.
- `statements` is one condition or a list that must hold together; conditions use `<`, `<=`, `>`, `>=`, `=`, `!=`, chains such as `1 < x < 3`, `&&`, `||` and parentheses.
- `options.domain` is `[low, high]`; a bounded interval is needed when the solutions repeat.
- `'true'` for every real number of the domain and `'false'` for none.

## Examples

### Basic Examples

```ts
Reduce('x^2 > 4', 'x'); // => 'x < -2 || x > 2'
Reduce('(x - 1)/(x + 2) <= 0', 'x'); // => '-2 < x <= 1'
Reduce('sin(x) >= 1/2', 'x', { domain: [0, '2*pi'] }); // => 'pi/6 <= x <= 5*pi/6'
```

## See Also

[`FunctionDomain`](../f-2/FunctionDomain.md), [`Resolve`](Resolve.md), [`CylindricalDecomposition`](../c-1/CylindricalDecomposition.md), [`ForAll`](../f-1/ForAll.md).
