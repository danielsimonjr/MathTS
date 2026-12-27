# poissonBracket

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`cas/src/domain/vector-fields/hamiltonian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/cas/src/domain/vector-fields/hamiltonian.ts)

**Surfaces:** functions export

**Usage**

```ts
poissonBracket(f: SymInput, g: SymInput, coordinates: readonly string[], momenta: readonly string[]): string
```

**See Also:** [`hamiltonianVectorField`](../g-h/hamiltonianVectorField.md)
<!-- END GENERATED -->

Compute the canonical Poisson bracket of two expressions in paired position and momentum variables.

## Details

For each pair `(q, p)`, the bracket adds `(∂f/∂q)(∂g/∂p) − (∂f/∂p)(∂g/∂q)`. Pair the two nonempty lists by index and use a different variable name in every slot. When the second argument is the Hamiltonian, the result gives the change of the first expression along the flow. Add its explicit time derivative for the total rate of change.

## Examples

### Basic Examples

Reversing the arguments reverses the sign.

```ts
poissonBracket('q', 'p', ['q'], ['p']); // => '1'
poissonBracket('p', 'q', ['q'], ['p']); // => '-1'
```

Angular momentum is conserved in an isotropic two-dimensional oscillator.

```ts
poissonBracket('x*py - y*px', '(x^2 + y^2 + px^2 + py^2)/2', ['x', 'y'], ['px', 'py']); // => '0'
```

## See Also

[`hamiltonianVectorField`](../g-h/hamiltonianVectorField.md), [`hessian`](../g-h/hessian.md).
