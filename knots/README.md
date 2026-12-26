# MathTS knots

Construct an oriented link from a braid or enter the diagram directly. Analyze the projection and compute exact Laurent polynomials using `@danielsimonjr/mathts-algebra`. A difference in Jones polynomials distinguishes two oriented links. Equal polynomials cannot establish equivalence.

```ts node
import {
  analyzeDiagram,
  braidClosure,
  connectedSum,
  jonesPolynomial,
  kauffmanBracket,
  linkingNumber,
  mirrorDiagram,
  reduceBraidWord,
  torusLink,
  writhe,
} from '@danielsimonjr/mathts-knots';
import { formatLaurent } from '@danielsimonjr/mathts-algebra';

const hopf = braidClosure(2, [1, 1]);
analyzeDiagram(hopf).components; // [[5, 4], [6, 3]]
writhe(hopf); // 2
linkingNumber(hopf, 0, 1); // 1
formatLaurent(kauffmanBracket(hopf)); // '-A^4 - A^-4'
formatLaurent(jonesPolynomial(hopf)); // '-T^5 - T'
formatLaurent(jonesPolynomial(mirrorDiagram(hopf))); // '-T^-1 - T^-5'
reduceBraidWord(3, [1, 2, -2]); // [1]
const trefoil = torusLink(2, 3);
const squareKnot = connectedSum(trefoil, mirrorDiagram(trefoil));
writhe(squareKnot); // 0
```

## Diagram conventions

- A diagram has a `crossings` array and an optional `circles` count for components without crossings. For example, `{ crossings: [[-1, -2, 2, 1]], circles: 1 }` represents a positive kink and a separate circle.
- Each four-entry tuple starts at the incoming overpass and proceeds clockwise. Opposite positions belong to the same strand. Negative edge labels enter, positive labels leave. Every unsigned edge label must be a nonzero safe integer appearing once with each sign. The crossing sign is +1 when the second entry is negative and −1 otherwise.
- `analyzeDiagram` follows arcs and opposite positions to list components in order of first encountered incoming edge. Isolated circles come last. It separately traces faces by following each edge and turning clockwise one position. It checks V − E + F = 2 on each connected projection, retaining loops and parallel edges. A free circle gives two faces. The returned face counts refer to separate spheres.
- `writhe` sums all crossing signs. `linkingNumber` halves the signed crossing sum between two distinct components, indexed from zero and defaulting to 0 and 1. `mirrorDiagram` swaps overpasses and underpasses. `connectedSum` joins two single-component knots by cutting an arc in each and reconnecting along the orientation.
- `braidClosure` takes a strand count and a word, read top to bottom with all strands oriented downward. Generator +i crosses strand i over its right neighbor, counting from one. Generator −i reverses that crossing. Join corresponding top and bottom positions. `reduceBraidWord` cancels adjacent inverse letters only. A nonempty reduced word can still represent the identity. `torusLink(p, q)` closes the p-strand braid (σ₁ ⋯ σₚ₋₁)ᵠ, using the inverse word for negative q.

## Normalization and limits

Number the four ports 0 through 3 in tuple order. Pairing (0,3) and (1,2) contributes A. Pairing (0,1) and (2,3) contributes A⁻¹. A fully smoothed state with c circuits including isolated circles contributes its product of weights times δ^(c−1), where δ = −A² − A⁻². The unknot has bracket 1. By convention the empty diagram also has value 1. A positive kink multiplies the bracket by −A³.

`jonesPolynomial` multiplies this bracket by (−A³)^(−writhe) and substitutes T = A⁻² = t^(1/2). Both functions return a canonical Laurent polynomial with integer coefficients stored as exact fractions.

The default `'tangle'` method removes crossings in reverse input order, splices the two chosen pairs, and combines states with identical remaining connections, loop count and degree. It can still take exponential time. It stops at a budget of 16 million port visits across transitions or 20,000 states in a layer. The independent `'state-sum'` method enumerates every smoothing and traces circuits directly, up to 16 crossings. Both methods reject more than 128 crossings or 128 isolated circles. General diagram and braid operations allow up to 4,096 crossings, isolated circles, strands or generators each. Exceeded limits throw a `RangeError`.

## Numerical comparisons

[The five numerical examples in MathTS issue #3048](https://github.com/danielsimonjr/MathTS/issues/3048) correspond to [Jones sanity checks in quantum-topology at 4934c65](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/library/Canon/LinkPoly/Jones/Sanity.lean). The tests record declaration names, conventions and values in [jones-vectors.ts](tests/jones-vectors.ts). They construct the braid inputs independently and compare the derived signs before the coefficients. A separate test reverses one component on the same Hopf projection.

These are manual comparisons. This package does not import upstream Lean code (Apache-2.0) or prose (CC BY 4.0), run the extractor or certify the results. The [upstream README](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/README.md) describes distributed checks, incomplete proofs and disputed claims. Statement files can contain deliberate proof placeholders. For a proof review, follow the proof file recorded in the upstream results table and check the repository's fault and dispute lists.

## Braid equality and the Burau representation

`garsideNormalForm(n, word)` returns the classical left normal form Δᵖ x₁ ⋯ xᵣ as `{ power, factors }`. Here Δ is the positive half twist and each simple factor lists the one-based labels of the top strands as they appear at the bottom. Adjacent factors are left-weighted. A negative letter first contributes a negative power of Δ and a complementary positive simple braid. Moving powers left conjugates the crossed factors by the half twist.

`braidEqual` compares these forms in the same braid group. This decides braid equality within the work limits. Different braids can have equivalent link closures. The limits are 32 strands, 512 letters and two million transfers between adjacent factors.

`reducedBurau(n, word)` returns an (n−1) by (n−1) Laurent matrix in t. Before reduction, each positive generator acts on two adjacent coordinates by the block `[[1-t,t],[1,0]]`. Its columns fix the constant vector under matrix multiplication. Take the quotient by that vector using the images of the first n−1 standard basis vectors. Multiply in word order. The computation allows 16 strands and 128 letters. The representation is unfaithful for n ≥ 5. Equal matrices thus do not decide equality of braids in general.

```ts node
import {
  alexanderPolynomial,
  braidEqual,
  conwayPolynomial,
  garsideNormalForm,
  homflyPolynomial,
  reducedBurau,
} from '@danielsimonjr/mathts-knots';
import { formatLaurent } from '@danielsimonjr/mathts-algebra';

braidEqual(3, [1, 2, 1], [2, 1, 2]); // true
garsideNormalForm(3, [-1]); // { power: -1, factors: [[2, 3, 1]] }
formatLaurent(reducedBurau(2, [1])[0][0]); // '-t'
formatLaurent(homflyPolynomial(2, [1, 1, 1])); // 'a^-2*z^2 + 2*a^-2 - a^-4'
formatLaurent(conwayPolynomial(2, [1, 1, 1])); // 'z^2 + 1'
formatLaurent(alexanderPolynomial(2, [1, 1, 1])); // 'T^2 - 1 + T^-2'
```

## Polynomials of braid closures

`homflyPolynomial` uses aP₊ − a⁻¹P₋ = zP₀ and assigns the unknot 1. The Hecke trace has variables q and a Markov parameter b. Recover the coefficients in z = q − q⁻¹ by triangular elimination, substitute b = az/(a − a⁻¹), then multiply by a⁻ʷ ((a − a⁻¹)/z)^(n−1), where w is the writhe. These normalizing factors cancel both signs of braid stabilization.

`conwayPolynomial` specializes a to 1. `alexanderPolynomial` then substitutes z = T − T⁻¹ with T = t^(1/2), fixing the sign and monomial ambiguity through the Conway convention. For a knot this gives a symmetric polynomial equal to 1 at T = 1. These three operations inherit the Hecke implementation's limits of six strands, 128 generators and bounded basis transitions.

## Arc presentations, determinants and colourings

`wirtingerPresentation` assigns one generator per arc between undercrossings, including one for a component with no undercrossing. Signed indices start at one. At a positive crossing with incoming under-arc x, over-arc y and outgoing under-arc z, the relation is yxy⁻¹z⁻¹ = 1. At a negative crossing exchange x and z. This presentation can be passed to the algebra package's group operations within their size limits.

`foxColourings` counts solutions of x + z = 2y modulo a prime p by elimination, including the constant colourings. `linkDeterminant` computes the absolute value of an integer cofactor of the same matrix, with value one on the empty diagram and zero on a split link. Both accept up to 128 crossings, with p at most 65,521.

`quandleColourings` uses the zero-based table entry table[x][y] for x acted on by y. It checks idempotence, bijectivity of each right translation and right self-distributivity. At a positive crossing the result must equal z. At a negative crossing reverse x and z. The search uses the operation and its right inverse to propagate constraints. It allows at most 32 colours, 64 crossings and two million relation inspections.

```ts node
import {
  foxColourings,
  linkDeterminant,
  quandleColourings,
  torusLink,
  wirtingerPresentation,
} from '@danielsimonjr/mathts-knots';

const trefoil = torusLink(2, 3);
wirtingerPresentation(trefoil).generators; // 3
linkDeterminant(trefoil); // 3n
foxColourings(trefoil, 3); // 9n
const dihedral = [
  [0, 2, 1],
  [2, 1, 0],
  [1, 0, 2],
];
quandleColourings(trefoil, dihedral); // 9n
```

## Signed traversal codes and local moves

`gaussCode` records each visit to a crossing by its one-based index. A positive entry goes over and a negative entry goes under. An empty path represents an isolated circle. A separate signs array records the oriented sign of each crossing. `diagramFromGauss` reconstructs the cyclic order and checks planarity.

`dowkerCode` numbers the successive visits on a single knot starting at one. For each odd visit, record its even partner with positive sign if that even visit goes over and negative sign otherwise. This **extended** Dowker–Thistlethwaite convention retains the oriented signs in odd-visit order. `diagramFromDowker` requires those signs. Neither code is canonical. A round trip can change edge labels, starting points and component order.

`reidemeisterMove` takes the one-based crossing numbers of a monogon, bigon or triangle. One number removes a kink. Two numbers remove a cancelling pair with an overpassing strand. Three numbers slide a strand across a triangular face. If several faces qualify, the first in half-edge order is used. The function rejects invalid selections and alternating triangles. It does not insert new crossings or search for a simplification sequence.

```ts node
import {
  diagramFromDowker,
  diagramFromGauss,
  dowkerCode,
  gaussCode,
  reidemeisterMove,
} from '@danielsimonjr/mathts-knots';

const trefoil = diagramFromDowker({ even: [-4, -6, -2], signs: [1, 1, 1] });
gaussCode(trefoil).components; // [[1, -3, 2, -1, 3, -2]]
dowkerCode(trefoil).even; // [-4, -6, -2]
const kink = diagramFromGauss({ components: [[1, -1]], signs: [1] });
reidemeisterMove(kink, [1]).circles; // 1
```

## Twist families and surfaces

`twoBridgeLink` reads continued-fraction coefficients [a₁, a₂, …] as the four-plat of σ₂^a₁ σ₁^(−a₂) σ₂^a₃ ⋯. At each end it joins positions 1 and 2, then 3 and 4. An even-length list is converted to odd length by splitting its last term x into x−s and s, where s is ±1 with the sign of x and +1 for zero. `pretzelLink` uses signed two-strand twist boxes and connects adjacent pairs of ends cyclically along the top and bottom. In both families a positive twist places the top-left strand over its neighbor. Each component is oriented from its first unvisited crossing port in box order, starting at the top-left and proceeding clockwise. Up to 4,096 entries and 4,096 twists after expansion are supported.

`seifertCircles` follows the orientation-preserving smoothing at every crossing. The output lists cycles of unsigned edge labels. On a knot with n crossings and s cycles, `seifertGenusBound` returns (1+n−s)/2, the genus of this particular Seifert surface. The minimum can be smaller.

`goeritzMatrix` begins checkerboard colouring with the sector immediately before the first overpass white in each connected projection. Each crossing contributes +1 to the weighted Laplacian of the white regions if that sector is white locally, and −1 otherwise. Omit the initial region from each projection. The correction sums the contributions whose signs agree with the oriented crossing signs. `linkSignature` subtracts the correction from the signature of the reduced symmetric form, computed by exact congruences. The right-handed trefoil has signature −2. Both operations have a 128-crossing limit.

```ts node
import {
  goeritzMatrix,
  linkSignature,
  pretzelLink,
  seifertCircles,
  seifertGenusBound,
  twoBridgeLink,
} from '@danielsimonjr/mathts-knots';

const figureEight = twoBridgeLink([2, 2]);
seifertCircles(figureEight).length; // 3
seifertGenusBound(figureEight); // 1
linkSignature(figureEight); // 0
goeritzMatrix(pretzelLink([3, 3, 3])).matrix; // [[6n, -3n], [-3n, 6n]]
```

The [family tests](tests/diagrams.test.ts) compute independent expectations from continued-fraction numerators and sums of products of pretzel parameters. They also compare the direct Jones computation with the Hecke trace specialization a = T⁻² and z = T − T⁻¹, clearing negative powers of z before comparing. These checks do not cover an external catalogue of prime knots.

## Seifert matrices and Levine–Tristram signatures

`seifertMatrix(strands, word)` uses the canonical surface of a closed braid. For every consecutive pair of bands at the same strand position, take the cycle that goes up the stack through the earlier band and back through the later one. Order cycles by the second crossing. A band contributes minus half its crossing sign to the framing of each incident cycle. At adjacent strand positions the pairing detects alternating endpoints on the shared disc. Join disconnected surfaces by unknotted tubes and append a zero row and column for each tube. The matrix has at most 128 rows.

`levineTristramSignature(strands, word, order, power)` uses ω = exp(2πi power/order), with power defaulting to one. It computes the signature of (1 − ω)V + (1 − conjugate(ω))Vᵀ by Hermitian congruence over a cyclotomic field. A zero eigenvalue contributes zero, including at an Alexander root. The sign of a real pivot is certified by isolating 2 cos(2π/order) and bounding the error in the cosine recurrence. The calculation throws if the bound is inconclusive after 256 bisections. The order is from 1 to 32 and the surface may have at most 16 generators.

```ts node
import { seifertMatrix, levineTristramSignature } from '@danielsimonjr/mathts-knots';

const word = [1, 1, 1];
seifertMatrix(2, word); // [[-1n, 1n], [0n, -1n]]
levineTristramSignature(2, word, 2); // -2
levineTristramSignature(2, word, 6); // -1
```

## Coloured Jones and Khovanov homology

`colouredJonesPolynomial(diagram, colour)` accepts knots and uses the representation dimension as the colour, from one to four. Set n = colour − 1 and apply the Chebyshev recursion S₀ = 1, S₁ = x, Sₖ = x Sₖ₋₁ − Sₖ₋₂ to blackboard parallels. A nonempty cable uses the bracket with one factor of δ per loop. Divide by the corresponding unknot value and remove the twist (−1)ⁿ A^(n(n+2)) for each unit of writhe. The result uses T = A⁻². Every unknot evaluates to one, and colour two recovers ordinary Jones. Each cable is limited to 128 crossings and inherits the tangle work bounds.

`khovanovHomology(diagram, coefficients)` computes unreduced even groups over the integers by default or rationals with `'Q'`. A zero resolution uses the A smoothing. With r one-resolutions and n₊ positive and n₋ negative crossings, the degrees are i = r − n₋ and j = r + n₊ − 2n₋ + label degree. The labels 1 and X have degrees 1 and −1. Merges multiply in ℤ[X]/X² and splits send 1 to 1⊗X + X⊗1 and X to X⊗X. The sign of a differential counts the earlier one-resolutions. MathTS topology checks that the differential squares to zero and computes the groups in each quantum degree. Limits are eight crossings, eight free circles, 4,096 enhanced states and 128 generators per bidegree.

```ts node
import { colouredJonesPolynomial, khovanovHomology, torusLink } from '@danielsimonjr/mathts-knots';

const knot = torusLink(2, 3);
colouredJonesPolynomial(knot, 3).terms.length; // 7
khovanovHomology(knot).find((g) => g.j === 7)?.torsion; // [2n]
khovanovHomology(knot, 'Q').length; // 4
```

The tests compare the Seifert form against Goeritz signatures, Fox determinants and Alexander evaluations. They compare coloured trefoil coefficients with an independent two-strand channel sum. For a nonempty link with c components, the graded Euler characteristic is (−1)^(c−1) (T + T⁻¹) times the Jones polynomial in this package's convention.

## Prime knots through eight crossings

`primeKnotNames` lists the 35 Rolfsen names from 3_1 through 8_21.
`primeKnot(name)` returns a fresh diagram. The choices of handedness match
the checked Jones and signature conventions of the reference. The table
contains one representative per name, with mirror images available via
`mirrorDiagram`. An invariant match alone cannot establish knot equivalence.

```ts node
import { primeKnot, linkSignature, linkDeterminant } from '@danielsimonjr/mathts-knots';

linkSignature(primeKnot('3_1')); // -2
linkDeterminant(primeKnot('4_1')); // 5n
```

The projection codes in `src/prime.ts` were generated for MathTS and use
its MIT licence. The enumeration in `tools/prime-knots.mjs` builds odd-to-even
partner permutations, eliminates cyclically decomposable words and keeps a
dihedral representative. It checks the planar crossing signs and explores
crossing changes at eight crossings. The lookup keys prefer the fewest changes
from the alternating projection and then the least enumeration key.

The independent reference is Charles Livingston and Allison H. Moore,
[KnotInfo](https://knotinfo.org/), accessed via Sebastian Oehms's
[database-knotinfo 2026.12.16](https://pypi.org/project/database-knotinfo/2026.12.16/)
distribution (GPL). It is installed separately for verification. No database
rows, reference diagrams or GPL code are distributed here. The test compares
a digest of ordered tuples of name, nonzero Jones coefficients in ascending
powers of t, signature and determinant. Convert T powers to t powers by halving
each exponent. Both Jones algorithms are checked on every listed diagram.

To reproduce the comparison after building the workspace, run these commands
from the package directory with Python 3.10 or later in a virtual environment.

```sh
python -m pip install database-knotinfo==2026.12.16
node tools/prime-knots.mjs > /tmp/mathts-candidates.json
python tools/compare-knotinfo.py /tmp/mathts-candidates.json
```

## Inserting Reidemeister moves

Use `insertReidemeisterI` to add a signed kink and `insertReidemeisterII`
to insert a cancelling pair. Each position is a zero-based pair of component
and incoming edge index in the traversal returned by `analyzeDiagram`.
For a free circle, use edge index zero. The functions rebuild the diagram
from the signed traversal, so edge labels may change. The original crossings
retain their numbers. The inserted crossings come last.

```ts node
import {
  braidClosure,
  insertReidemeisterI,
  insertReidemeisterII,
  reidemeisterMove,
} from '@danielsimonjr/mathts-knots';

const unlink = braidClosure(2, []);
insertReidemeisterI(unlink, [0, 0], -1).crossings.length; // 1
const bigon = insertReidemeisterII(unlink, [0, 0], [1, 0]);
reidemeisterMove(bigon, [1, 2]).circles; // 2
```

For move I the sign defaults to positive and the first pass goes over
unless the fourth argument is false. For move II the first selected arc
passes over the second twice. The optional fourth argument fixes the sign
of the first crossing along the overpassing arc. The two signs are opposite.
The algorithm tries local orders and checks for a planar embedding with a
removable two-sided face. Incompatible positions or signs throw.
