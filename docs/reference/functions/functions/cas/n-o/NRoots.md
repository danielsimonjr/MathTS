# NRoots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/root-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/root-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
NRoots(equation: string, variable: string): Array<number | Complex>
```

**See Also:** [`NSolve`](NSolve.md) · [`RootReduce`](../r/RootReduce.md) · [`Roots`](../r/Roots.md) · [`ToRadicals`](../t-z/ToRadicals.md)
<!-- END GENERATED -->

All complex roots of a polynomial equation, numerically.

## Details

- `NRoots(equation, variable)` returns every complex root, repeated by multiplicity: real roots first in ascending order, then Complex roots.
- The equation is a polynomial equation, or an expression that is set to zero.

## Examples

### Basic Examples

```ts
NRoots('x^5 = 1', 'x').length; // => 5
```

## See Also

[`NSolve`](NSolve.md), [`Roots`](../r/Roots.md), [`ToRadicals`](../t-z/ToRadicals.md).
