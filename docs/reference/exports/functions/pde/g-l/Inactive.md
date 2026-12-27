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

- `Inactive(head, ...args)` records an operator name and a copy of the argument list. It leaves nested operators unevaluated.
- With a function as `head`, `activate()` calls the function with those arguments. A string head produces an `{ activated, args }` record on activation. Other head types raise a `TypeError`.

## Examples

### Basic Examples

```ts
const expression = Inactive('Div', Inactive('Grad', 'u'));
expression.head; // => 'Div'
expression.args[0].head; // => 'Grad'
expression.args[0].args; // => ['u']
```

### Possible Issues

```ts
let rejected = false;
try {
  Inactive(42);
} catch (e) {
  rejected = e instanceof TypeError;
}
rejected; // => true
```

## See Also

[`DiffusionPDETerm`](../a-d/DiffusionPDETerm.md) builds the canonical inactive form `-∇·(c ∇u)` directly.
