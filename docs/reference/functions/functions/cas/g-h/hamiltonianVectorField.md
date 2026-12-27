# hamiltonianVectorField

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`cas/src/domain/vector-fields/hamiltonian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/cas/src/domain/vector-fields/hamiltonian.ts)

**Surfaces:** functions export

**Usage**

```ts
hamiltonianVectorField(hamiltonian: SymInput, coordinates: readonly string[], momenta: readonly string[]): string[]
```

**See Also:** [`poissonBracket`](../p-q/poissonBracket.md)
<!-- END GENERATED -->

Derive the rates of change of positions and momenta from a Hamiltonian.

## Details

Pair each position with the momentum at the same index. For a Hamiltonian `H`, the result lists all derivatives `∂H/∂p`, followed by all derivatives `−∂H/∂q`. Symbols outside the two lists act as parameters. Both lists must be nonempty, have the same length and contain distinct variable names across the two lists.

## Examples

### Basic Examples

A unit-mass spring has velocity `p` and restoring force `-k*q`.

```ts
hamiltonianVectorField('p^2/2 + k*q^2/2', ['q'], ['p']); // => ['p', '-k * q']
```

For two coordinates, both velocities come before the two forces.

```ts
hamiltonianVectorField('px*py + x*y', ['x', 'y'], ['px', 'py']); // => ['py', 'px', '-y', '-x']
```

## See Also

[`poissonBracket`](../p-q/poissonBracket.md), [`gradientSymbolic`](gradientSymbolic.md).
