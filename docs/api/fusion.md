# Fusion rings and modular categories

Import from `@danielsimonjr/mathts-fusion`. Simple objects are indexed from zero. Object zero is the tensor unit.

## Fusion rings

`fusionRing(N)` validates and copies a cubic tensor. The entry `N[a][b][c]` counts copies of c in a ⊗ b. The input has rank 1 through 16 and multiplicities from 0 through 100,000. Validation checks the unit, unique two-sided duals, Frobenius reciprocity and associativity. The bound keeps all products and partial sums within the safe integer range.

```ts
import { fusionRing, fusionProduct, universalGrading } from '@danielsimonjr/mathts-fusion';

const ring = fusionRing([
  [
    [1, 0],
    [0, 1],
  ],
  [
    [0, 1],
    [1, 1],
  ],
]);
fusionProduct(ring, [0n, 1n], [0n, 1n]); // [1n, 1n]
universalGrading(ring).degrees; // [0, 0]
```

`fusionProduct` multiplies two bigint coefficient vectors. `fusionRingProduct` takes the tensor product of two rings with the second index varying fastest. `universalGrading` identifies all simple summands of each product, closes this equivalence under multiplication and returns the degrees and group table.

`frobeniusPerronDimensions(ring, tolerance)` uses binary64 power iteration on the sum of the fusion matrices. It normalizes at the unit and checks the relative residual of every product against the supplied tolerance, by default 1e-12. It throws after 1,024 unsuccessful iterations. This numerical test does not certify algebraic equality.

## Exact models

Every model includes the ring, the positive dimensions, their Euclidean norm D, normalized symmetric S, the diagonal entries of T (topological spins), and the F, inverseF and R functions. These quantities use exact CyclotomicNumber coordinates. Arithmetic requires a common field order.

- `fibonacciCategory()` restricts SU(2) level 3 to labels 0 and 2 and renumbers them 0 and 1. The dimension of τ is the positive root φ = (1 + √5)/2 and its spin is exp(4πi/5).
- `isingCategory()` uses the order 1, σ, ψ with σ twist exp(πi/8). The SU(2) level 2 category has the same fusion rules and a different σ twist exp(3πi/8).
- `cyclicCategory(n, m)` uses the quadratic form q(a) = exp(πi m a²/n) on ℤ/n for 1 ≤ n ≤ 8. Require mn even and gcd(m,n) = 1 for well-definedness and nondegeneracy. The default m is 1 for even n and 2 for odd n. S uses the conjugate bicharacter divided by √n. The associator is (−1) raised to m a floor((b+c)/n).
- `su2Category(k)` uses twice-spin labels 0 through k for 1 ≤ k ≤ 8. With r = k + 2 the normalized entry is S(a,b) = √(2/r) sin(π(a+1)(b+1)/r). T(a) = exp(πi a(a+2)/(2r)).

`F(a,b,c,d,e,f)` sends the left tree with intermediate e to the right tree with intermediate f, both with total d. The last two arguments are reversed for `inverseF`. `R(a,b,c)` exchanges a and b counterclockwise in channel c. Forbidden channels return zero. The quantum Racah formula rescales the trivalent vertex a,b → e by Δ(a,b,e)√[e+1], where Δ is the usual quantum triangle factor. Only squared triangle factors remain in F. This gives cyclotomic coordinates even for Fibonacci, whose orthonormal basis uses √φ. The resulting matrices need not be unitary in the ordinary Euclidean metric.

`checkPentagon` verifies inverse associators and both reassociation paths. `checkHexagon` checks the braiding and the reverse braiding. These exhaustive checks are intended for small ranks and can be slow at high levels. `checkModularData` verifies symmetry, unitarity, charge conjugation, the Gauss phase relation (ST)³ = exp(2πic/8) S² and the integral Verlinde rule by simultaneous diagonalization. `centralChargePhase` returns the normalized Gauss sum. `centralCharge` expresses c modulo 8 as a reduced fraction.

## Surfaces, braids and three-manifolds

`verlindeDimension(model, genus, points)` sums the product of the labeled S entries times S(0,j) to power 2−2g−number of points over columns j. It returns a nonnegative bigint. Genus and point count are each bounded by 128.

`braidRepresentation(model, particle, strands, total, word)` acts on rows indexed by left-associated paths beginning at zero. Generators are one-based signed integers applied from left to right. A crossing is computed by F, R and inverse F. The space may be empty. Limits are 2 through 32 identical strands, 64 paths and 256 letters.

`lensSpaceWRT(model,p,q)` uses positive p/q surgery, the negative continued fraction and one inverse Gauss phase per positive pivot. The parameters are coprime with 1 ≤ q ≤ p ≤ 10,000 and q defaults to one. Chains have at most 128 coefficients. L(1,1) is the three-sphere with value 1/D. L(0,1) is also supported and gives one.

`turaevViro(model,tetrahedra,maxStates)` accepts increasing vertex lists, for example the tetrahedra in level 3 of a MathTS topology simplicial complex. Supply a closed connected orientable triangulated three-manifold. Face pairing, connectivity and coherent orientations are checked. The caller must ensure spherical vertex links. There are at most 128 distinct tetrahedra. The state budget counts partial edge colorings, defaults to 50,000 and may be raised to 1,000,000. Each edge contributes its dimension. Each positive tetrahedron contributes F divided by the left intermediate dimension and each negative one inverse F divided by the right intermediate dimension. Each vertex contributes D⁻².

```ts
import { cyclicCategory, lensSpaceWRT, turaevViro } from '@danielsimonjr/mathts-fusion';

const vertices = [0, 1, 2, 3, 4];
const sphere = vertices.map((i) => vertices.filter((j) => i !== j));
const model = cyclicCategory(3);
const wrt = lensSpaceWRT(model, 1);
turaevViro(model, sphere).equals(wrt.mul(wrt.conjugate())); // true
```

## Reference checks

- [SageMath 10.6 A1 level 2 solver example](https://github.com/sagemath/sage/blob/10.6/src/sage/algebras/fusion_rings/f_matrix.py#L475-L489). In the block with four spin-½ labels, match the unit entry and explicitly rescale row and column 2 to compare all four entries. The ratio of the diagonal product to the off-diagonal product is −1 in both bases. The two products individually depend on the choice of basis.
- [SageMath Gauss sum and central charge](https://github.com/sagemath/sage/blob/10.6/src/sage/algebras/fusion_rings/fusion_ring.py#L716-L725).
- [Rowell, Stong and Wang, On classification of modular tensor categories, section 5](https://arxiv.org/abs/0712.1377). Compare Fibonacci and Ising dimensions, spins and braiding.
- For six spins equal to one the normalized quantum 6j reduces to ([5]−1)/[4]!. The integration test checks this identity numerically at two finite levels and compares its large-level limit with MathTS `wigner6j(1,1,1,1,1,1)` = 1/6.

The [GAP 4.14.0 fixtures](../../fusion/tests/reference.test.ts) cover all eight supported SU(2) levels. They compare every normalized S entry, ribbon twist and fusion coefficient, as well as dimensions computed by sewing handles. See the [reproduction guide](../../tools/reference-data/README.md) for the pins and comparison with quantum-topology results 338 and 565.
