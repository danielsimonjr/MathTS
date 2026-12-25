# eliminate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
eliminate(system: string[], variable: string | string[]): string[]
```

**See Also:** [`combine`](../c-3/combine.md) · [`complexExpand`](../c-3/complexExpand.md) · [`element`](element.md) · [`fullSimplify`](../f-2/fullSimplify.md) · [`functionExpand`](../f-2/functionExpand.md) · [`normalForm`](../n-1/normalForm.md) · [`powerExpand`](../p-3/powerExpand.md) · [`reduce`](../r-1/reduce.md)
<!-- END GENERATED -->

Eliminate variables from a system of polynomial equations by computing the elimination ideal (a lex Groebner basis).

## Details

- `system` — Equations as `'lhs = rhs'` strings, or bare polynomials read as `'expr = 0'`.
- `vars` — One or more variable names to eliminate.
- The result keeps only the basis elements free of the eliminated variables, returned as `'<poly> = 0'` strings; when nothing survives, an `Error` reports an underdetermined system.

## Examples

### Basic Examples

```ts
eliminate(['x^2 + y^2 = 4', 'y = x'], 'y'); // => ['x^2 - 2 = 0']
```

## See Also

[[`solve`](../../cas/s-1/Solve.md)](../../cas/s-1/Solve.md) of the numeric solvers in code style.
