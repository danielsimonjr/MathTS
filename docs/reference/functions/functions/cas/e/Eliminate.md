# Eliminate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/groebner-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/groebner-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
Eliminate(system: string[], vars: string | string[]): string[]
```

**See Also:** [`GroebnerBasis`](../g-h/GroebnerBasis.md)
<!-- END GENERATED -->

Remove variables from a system of polynomial equations.

## Details

- `Eliminate(system, vars)` removes one or more variables from the equations by a Gröbner basis and returns the surviving equations as `'<poly> = 0'` strings.
- Each entry of `system` is an equation (`'x + y = 1'`) or a bare polynomial ( `'x + y - 1'`, treated as `= 0`); `vars` is the name or the list of names to eliminate.

## Examples

### Basic Examples

```ts
Eliminate(['x + y = 1', 'x - y = 3'], 'y'); // => ['x - 2 = 0']
```

## See Also

[`GroebnerBasis`](../g-h/GroebnerBasis.md), [`Solve`](../s-1/Solve.md), [`Reduce`](../r/Reduce.md).
