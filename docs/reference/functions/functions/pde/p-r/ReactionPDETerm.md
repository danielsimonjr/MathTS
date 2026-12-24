# ReactionPDETerm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-source-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-source-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
ReactionPDETerm(vars: PDEVariablesInput, reactionCoeff: PDECoeffValue): PDETermDescriptor
```

**See Also:** [`LaplacianPDETerm`](../g-l/LaplacianPDETerm.md) · [`SourcePDETerm`](../s-w/SourcePDETerm.md)
<!-- END GENERATED -->

Wolfram-style reaction term descriptor `a u`.

## Details

- `ReactionPDETerm(vars, reactionCoeff)` builds a frozen descriptor with `kind: 'ReactionPDETerm'`; `reactionCoeff` is required and may be a number, a non-empty array, or a callback.
- The `symbolicForm` renders as `1 * u` for a reaction coefficient of `1`.
- `vars` accepts the `{ dependent, independent, time? }` object or the Wolfram tuple.

## Examples

### Basic Examples

```ts
const d = ReactionPDETerm(['u', ['x']], 1);
d.kind; // => 'ReactionPDETerm'
```

## See Also

[`SourcePDETerm`](../s-w/SourcePDETerm.md) and [`DiffusionPDETerm`](../a-d/DiffusionPDETerm.md).
