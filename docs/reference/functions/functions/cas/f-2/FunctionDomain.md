# FunctionDomain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/domain-and-range/function-domain.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/domain-and-range/function-domain.ts)

**Surfaces:** functions export

**Usage**

```ts
FunctionDomain(f: SymInput, variable: string | readonly string[]): string
```

**See Also:** [`FunctionRange`](FunctionRange.md)
<!-- END GENERATED -->

The real domain of a function, as a condition.

## Details

- `FunctionDomain(f, variable)` returns the largest condition on its variables under which the function is real.
- For one variable without parameters the condition is solved into an interval form; a condition with infinitely many intervals (`tan(x)`), with parameters or with several variables stays as an inequality. An end point without a closed form is a decimal.
- Returns `'true'` or `'false'` for a decided domain.

## Examples

### Basic Examples

```ts
FunctionDomain('sqrt(x^2 - 1)/(x - 2)', 'x'); // => 'x <= -1 || (1 <= x && x < 2) || x > 2'
FunctionDomain('log(1 - x^2 - y^2)', ['x', 'y']); // => '1 - x^2 - y^2 > 0'
```

## See Also

[`FunctionRange`](FunctionRange.md), [`discontPoints`](../d-2/discontPoints.md), [`Reduce`](../r/Reduce.md).
