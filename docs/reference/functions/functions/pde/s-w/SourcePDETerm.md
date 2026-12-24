# SourcePDETerm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-source-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-source-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
SourcePDETerm(vars: PDEVariablesInput, source: PDECoeffValue): PDETermDescriptor
```

**See Also:** [`LaplacianPDETerm`](../g-l/LaplacianPDETerm.md) · [`ReactionPDETerm`](../p-r/ReactionPDETerm.md)
<!-- END GENERATED -->

Wolfram-style source term descriptor with `coefficient` = `f`.

## Details

- `SourcePDETerm(vars, source)` builds a frozen descriptor with `kind: 'SourcePDETerm'`; the term stands on the operator side as `-∇·(c ∇u) + a u - f = 0`, so the `symbolicForm` is `-(f)`.
- `source` is required: a number, a non-empty array, or a callback; anything else throws.
- `vars` accepts the `{ dependent, independent, time? }` object or the Wolfram tuple.

## Examples

### Basic Examples

```ts
const d = SourcePDETerm(['u', ['x']], 1);
d.kind; // => 'SourcePDETerm'
d.coefficient; // => 1
```

## See Also

[`ReactionPDETerm`](../p-r/ReactionPDETerm.md) for the `a u` term, and [`LaplacianPDETerm`](../g-l/LaplacianPDETerm.md).
