# NSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/root-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/root-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
NSolve(equations: string | readonly string[], variables: string | readonly string[], options: SymbolicSolveOptions = {}): Array<Record<string, number | Complex>>
```

**See Also:** [`NRoots`](NRoots.md) · [`RootReduce`](../r/RootReduce.md) · [`Roots`](../r/Roots.md) · [`ToRadicals`](../t-z/ToRadicals.md)
<!-- END GENERATED -->

Numeric solutions of an equation or a polynomial system.

## Details

- `NSolve(equations, variables, options?)` returns one record of values per solution.
- A polynomial equation of any degree gives all of its complex roots; any other equation in one unknown is scanned for real roots on `options.range` (default `[-100, 100]`).
- `options` carries `domain`, `range` and `multiplicity`.

## Examples

### Basic Examples

```ts
NSolve('x^2 = 2', 'x'); // => [{ x: -1.4142135623730951 }, { x: 1.414213562373095 }]
NSolve(['x + y = 3', 'x*y = 2'], ['x', 'y']); // => [{ x: 2, y: 1 }, { x: 1, y: 2 }]
```

## See Also

[`NSolveValues`](NSolveValues.md), [`NRoots`](NRoots.md), [`Solve`](../s-1/Solve.md).
