# fullSimplify

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fullSimplify(expr: string, options?: CasSimplifyOptions): string
```

**See Also:** [`combine`](../c-3/combine.md) · [`complexExpand`](../c-3/complexExpand.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`functionExpand`](functionExpand.md) · [`normalForm`](../n-1/normalForm.md) · [`powerExpand`](../p-3/powerExpand.md) · [`reduce`](../r-1/reduce.md)
<!-- END GENERATED -->

Full symbolic simplification with exact rational arithmetic, polynomial canonicalization, GCD cancellation, trigonometric and hyperbolic identities, exp/log/sqrt inverses, and assumption-aware rules.

## Details

- `expr` — Expression string.
- `local` — Optional local assumptions passed through to the refinement steps.
- Every simplification step of the CAS engine runs until no lower-complexity form is found.

## Examples

### Basic Examples

```ts
fullSimplify('(x^2 - 1)/(x - 1)'); // => 'x + 1'
fullSimplify('sin(x)^2 + cos(x)^2'); // => '1'
```

## See Also

[`casSimplify`](../../cas/c-1/casSimplify.md) in code style, [[`factor`](../f-1/factor.md)](../f-1/factor.md) factors polynomials, [`powerExpand`](../p-3/powerExpand.md) expands powers.
