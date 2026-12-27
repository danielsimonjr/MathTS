# @danielsimonjr/mathts-cas API reference

Use `@danielsimonjr/mathts-cas` to work with symbolic expressions, solve equations,
compute derivatives and integrals, and study Hamiltonian systems.

## Build the workspace

The [CAS package](../../cas/README.md) is available from source. Run these commands
at the MathTS repository root to build it and its dependencies.

```sh
bun install
bunx turbo build --filter=@danielsimonjr/mathts-cas
```

## Work with polynomials

`CoefficientList` takes a polynomial and the name of its variable. For a string
input it returns expression strings in ascending powers, starting with the
constant term. The zero in the third slot marks the missing quadratic term.

```ts
import { CoefficientList, solve } from '@danielsimonjr/mathts-cas';

console.log(CoefficientList('(x-1)^2*(x+2)', 'x')); // ['2', '-3', '0', '1']
console.log(solve('x^2 - 4', 'x')); // [-2, 2]
```

## Derive Hamilton's equations

`hamiltonianVectorField(H, coordinates, momenta)` returns the position rates
`∂H/∂p` followed by the momentum rates `−∂H/∂q`. The two arrays pair by index.
Supply equally long, nonempty arrays of variable names. Each name must occur
only once across both arrays.

For a pendulum with scaled energy `p²/6 − cos(q)`, the angular velocity is
`p/3` and the torque is `−sin(q)`. Taking the Poisson bracket of the momentum
with the energy gives the same torque.

```ts
import { hamiltonianVectorField, poissonBracket, sym } from '@danielsimonjr/mathts-cas';

const energy = sym('p^2/6 - cos(q)');
console.log(hamiltonianVectorField(energy, ['q'], ['p'])); // ['p / 3', '-sin(q)']
console.log(poissonBracket('p', energy, ['q'], ['p'])); // '-sin(q)'
console.log(poissonBracket('q', 'p', ['q'], ['p'])); // '1'
```

`poissonBracket(f, H, coordinates, momenta)` gives the rate of change of `f`
along the flow. If `f` also depends explicitly on time, add its partial time
derivative to get the total rate.

## Migrate existing code

Existing CAS imports from `@danielsimonjr/mathts-functions` continue to work.
To migrate one module at a time, change the import path for its symbolic
operations and keep unrelated imports in the functions package. Use the public
package roots. Both share the same expression constructors, evaluator and assumptions.

```ts
import { refine, sym } from '@danielsimonjr/mathts-functions';
import { SymExpr, withAssumptions } from '@danielsimonjr/mathts-cas';

const width = sym('w');
console.log(width instanceof SymExpr); // true
console.log(withAssumptions('w > 0', () => refine('sqrt(w^2)'))); // 'w'
```

`withAssumptions` restores the previous assumptions when the synchronous
callback exits. Here the positive-width assumption applies only to the
simplification inside the callback.

See the [public API index](./API.md) for the full list of operations and the
[functions architecture](../../functions/ARCHITECTURE.md) for the shared build.
