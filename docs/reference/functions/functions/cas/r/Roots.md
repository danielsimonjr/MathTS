# Roots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/root-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/root-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
Roots(equation: string, variable: string, options: RadicalOptions = {}): string
```

**See Also:** [`NRoots`](../n-o/NRoots.md) · [`NSolve`](../n-o/NSolve.md) · [`RootReduce`](RootReduce.md) · [`ToRadicals`](../t-z/ToRadicals.md)
<!-- END GENERATED -->

The roots of a polynomial equation as a disjunction.

## Details

- `Roots(equation, variable, options?)` returns one `x = value` per root, real roots first in ascending order, each repeated by its multiplicity; a factor of degree 5 or more without a radical form gives `Root([c0, c1, ...], k)` texts.
- Returns `'false'` when a constant equation has no solution.
- Throws a RangeError when the equation is not a polynomial, or when every value solves it.

## Examples

### Basic Examples

```ts
Roots('x^3 = 2*x^2', 'x'); // => 'x = 0 || x = 0 || x = 2'
```

## See Also

[`Solve`](../s-1/Solve.md), [`ToRadicals`](../t-z/ToRadicals.md), [`NRoots`](../n-o/NRoots.md).
