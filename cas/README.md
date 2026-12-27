# @danielsimonjr/mathts-cas

Work with symbolic expressions, polynomials, derivatives, integrals and equations in MathTS.
The package uses the evaluator and assumption store from `@danielsimonjr/mathts-functions`.
Existing CAS imports from that package continue to work.

## Try it in the workspace

From the MathTS repository root, run `bun install` and then
`bunx turbo build --filter=@danielsimonjr/mathts-cas`. This builds the functions dependency too.

## Polynomial coefficients and derivatives

With a string input, `CoefficientList` returns expression strings in ascending powers,
including zero coefficients. The Hessian uses the supplied variable order for both axes.

```ts node
import { CoefficientList, hessian } from '@danielsimonjr/mathts-cas';

console.log(CoefficientList('x^3 + 2*x + 1', 'x')); // ['1', '2', '0', '1']
console.log(hessian('x^2*y + y^3', ['x', 'y'])); // [['2 * y', '2 * x'], ['2 * x', '6 * y']]
```

## Hamiltonian dynamics

For a spring with unit mass, Hamilton's equations give the velocity and restoring force.
The stiffness `k` stays symbolic. The Poisson bracket of an observable with the Hamiltonian
gives its rate of change along the flow. Add the partial time derivative if the observable
also depends explicitly on time.

```ts node
import { hamiltonianVectorField, poissonBracket, sym } from '@danielsimonjr/mathts-cas';

const energy = sym('p^2/2 + k*q^2/2');
console.log(hamiltonianVectorField(energy, ['q'], ['p'])); // ['p', '-k * q']
console.log(poissonBracket('p', energy, ['q'], ['p'])); // '-k * q'
console.log(poissonBracket(energy, energy, ['q'], ['p'])); // '0'
```

Pair the coordinates and momenta by index, with a distinct name for each variable.
The vector field lists all position rates followed by all momentum rates.
For an isotropic oscillator in the plane, angular momentum is conserved.

```ts node
import { poissonBracket } from '@danielsimonjr/mathts-cas';

const angularMomentum = 'x*py - y*px';
const energy = '(x^2 + y^2 + px^2 + py^2)/2';
console.log(poissonBracket(angularMomentum, energy, ['x', 'y'], ['px', 'py'])); // '0'
```
