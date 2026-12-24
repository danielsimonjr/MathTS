# Inactive

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-symbolic/pde-terms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-symbolic/pde-terms.ts)

**Surfaces:** functions export

**Usage**

```ts
Inactive(head: string | ((...args: unknown[]) => unknown), ...args: unknown[]): PDEInactiveDescriptor
```

**See Also:** [`ConservativeConvectionPDETerm`](../a-d/ConservativeConvectionPDETerm.md) · [`ConvectionPDETerm`](../a-d/ConvectionPDETerm.md) · [`DerivativePDETerm`](../a-d/DerivativePDETerm.md) · [`DiffusionPDETerm`](../a-d/DiffusionPDETerm.md) · [`DirichletCondition`](../a-d/DirichletCondition.md) · [`NeumannValue`](../m-n/NeumannValue.md) · [`PeriodicBoundaryCondition`](../p-r/PeriodicBoundaryCondition.md)
<!-- END GENERATED -->

Inert operator wrapper `Inactive[head, ...args]` for formal PDE structure.

## Details

- `Inactive(head, ...args)` builds a frozen descriptor with `kind: 'Inactive'` holding the `head` and its `args` without expanding any derivative: the symbolic pipeline carries divergence/gradient structure formally, as in Wolfram's `Inactive`.
- `head` must be a string (an operator name such as `'Div'`) or a function; anything else throws `TypeError`.

## Examples

### Basic Examples

```ts
Inactive('Div', Inactive('Grad', 'u'));
```

### Possible Issues

```ts
try {
  Inactive(42);
} catch (e) {
  e instanceof TypeError; // => true
}
```

## See Also

[`DiffusionPDETerm`](../a-d/DiffusionPDETerm.md) builds the canonical inactive form `-∇·(c ∇u)` directly.
