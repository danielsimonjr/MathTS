# @danielsimonjr/mathts-fusion

Small fusion rings, modular categories, braids and 3-manifold invariants. The built-in models use exact cyclotomic arithmetic from MathTS algebra.

```ts node
import {
  fibonacciCategory,
  checkPentagon,
  checkHexagon,
  verlindeDimension,
} from '@danielsimonjr/mathts-fusion';

const fib = fibonacciCategory();
const d = fib.dimensions[1];
d.mul(d).equals(d.add(1n)); // true
checkPentagon(fib); // true
checkHexagon(fib); // true
verlindeDimension(fib, 2); // 5n
```

The unit has index zero. Fibonacci labels are the unit and τ. Ising labels are the unit, σ and ψ. SU(2) labels are twice the spin. For a general ring, `frobeniusPerronDimensions` returns numerical approximations with a relative residual check.

```ts node
import { isingCategory, braidRepresentation, lensSpaceWRT } from '@danielsimonjr/mathts-fusion';

const model = isingCategory();
const braid = braidRepresentation(model, 1, 3, 1, [1, 2, 1]);
braid.paths.length; // 2
lensSpaceWRT(model, 1).mul(model.D).equals(1n); // true
```

See the [fusion reference](https://github.com/danielsimonjr/MathTS/blob/main/docs/api/fusion.md) for conventions, work limits and examples.

## Face-paired triangulations

`pairedTuraevViro` consumes a validated, orientable, branched triangulation
from MathTS topology. Each shared edge receives one color, including edges
identified inside the same tetrahedron. The same state budget and normalization
apply as for `turaevViro`. Face identifications must preserve local vertex
order. For example, pass `lensSpaceTriangulation(5, 2)` from the topology
package to compute a sum on five tetrahedra. Its value is the squared
modulus of `lensSpaceWRT(model, 5, 2)`.
