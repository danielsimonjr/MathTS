# MathTS Lie theory

Finite irreducible root systems, highest-weight representations and matrix Lie algebras. Dimensions and multiplicities are `bigint`. Rational coordinates use `Fraction` and quantum computations use exact Laurent polynomials.

```ts node
import {
  analyzeLieAlgebra,
  branchCharacter,
  cartanData,
  casimirEigenvalue,
  crystalOperator,
  matrixLieBracket,
  lieCharacter,
  quantumDimension,
  tensorDecomposition,
  vectorRMatrix,
  weylDimension,
  weylElement,
  weylOrbit,
} from '@danielsimonjr/mathts-lie';
import { formatLaurent } from '@danielsimonjr/mathts-algebra';

cartanData('E8').weylOrder; // 696729600n
weylDimension('E8', [0, 0, 0, 0, 0, 0, 0, 1]); // 248n
weylElement('A2', [1, 2, 1, 2]).length; // 2
weylOrbit('A2', [1, 0]); // [[1, 0], [-1, 1], [0, -1]]
casimirEigenvalue('A1', [1]).toFraction(); // '3/2'
lieCharacter('A2', [1, 1]).find((t) => t.weight.join() === '0,0')?.multiplicity; // 2n
tensorDecomposition('A1', [1], [1]).map((t) => t.weight); // [[2], [0]]
branchCharacter('A2', [1, 0], 'A1', [1]).map((t) => t.weight); // [[1], [0]]
crystalOperator([[1, 1], [2]], 1, 'f'); // [[1, 2], [2]]
formatLaurent(quantumDimension('A1', [2])); // 'q^2 + 1 + q^-2'
vectorRMatrix(2, 'sl').size; // 4

const e = [
  [0n, 1n],
  [0n, 0n],
];
const f = [
  [0n, 0n],
  [1n, 0n],
];
const h = matrixLieBracket(e, f); // [[1n, 0n], [0n, -1n]]
analyzeLieAlgebra([e, f, h]).semisimple; // true
```

## Coordinates and Weyl groups

Use Bourbaki numbering, starting at one. Accepted types are A₁–A₁₆, B₂–B₁₆, C₂–C₁₆, D₄–D₁₆, E₆–E₈, F₄ and G₂. Write them as strings such as `'B3'`. In D the fork is at n−2. In E the chain starts 1–3–4 and node 2 meets 4. In F₄ nodes 1 and 2 are long, and in G₂ node 1 is short.

- `cartanData` uses Cᵢⱼ = ⟨αᵢ∨, αⱼ⟩. Its diagram edges give the node numbers, multiplicity and short end of a multiple edge. Roots use simple-root coordinates. The corresponding coroots at the same indices use simple-coroot coordinates. Each fundamental weight is a row of coefficients in simple roots. The highest root is the last positive root in increasing height. Half the squared lengths use shortest root squared length 2.
- `weylElement` multiplies simple reflections, with the rightmost acting first. Pass a singleton word for a reflection, an empty array for the identity, or `'longest'`. Matrix columns give images of simple roots. Successive right descents yield a reduced expression. The group order is the product of the exponents plus one each.
- `weylOrbit` and all representation functions take integral Dynkin labels, the coefficients in the fundamental-weight basis. A simple reflection subtracts the corresponding label times a column of C. Only orbit inputs may have negative labels.

## Representations

`weylDimension` multiplies the positive-coroot factors in Weyl's dimension formula. `lieCharacter` enumerates simple-root strings in height order and uses Freudenthal's recursion. It returns weights and their multiplicities. `tensorDecomposition` and `branchCharacter` return highest weights and their multiplicities. Both use signed reflections after adding the Weyl vector, discarding weights on walls. Branching accepts a connected subdiagram specified in target node order and omits the central torus. `casimirEigenvalue` computes (λ, λ + 2ρ) with long roots of squared length 2.

For A₁ the nonnegative label m corresponds to spin j = m/2. The [integration tests](../tests/integration/lie.test.ts) compare exact multiplicities with sums of squared Clebsch–Gordan coefficients. They check the phase of the spin-½ matrix using `WignerD([j, m1, m2], -alpha, -beta, -gamma)` for the physics convention. The angular-momentum functions remain in the functions package.

`crystalOperator` reads the rows of a type A semistandard tableau bottom to top, each left to right. For node i, ignore all entries except i and i+1 and cancel adjacent pairs (i+1,i) repeatedly. The operator f changes the rightmost unmatched i to i+1, and e changes the leftmost unmatched i+1 to i. Missing edges return `null`.

## Matrix Lie algebras

`matrixLieBracket` computes XY − YX. `analyzeLieAlgebra` requires an independent basis of square integer matrices closed under brackets over the rationals. It expands each commutator in that basis. The Killing form is the trace of the product of the adjoint actions. Nondegeneracy tests semisimplicity in characteristic zero. Solvability is equivalent to the derived series reaching zero. A repeated dimension indicates stabilization.

## Quantum conventions

`quantumDimension` uses the symmetric integer [k] = q^(k−1) + q^(k−3) + ⋯ + q^(1−k). Multiply [(λ+ρ,α)] / [(ρ,α)] over positive roots α using short roots of squared length 2. The division is exact in the Laurent ring.

`vectorRMatrix(n)` returns sparse entries with zero-based row and column indices in lexicographic order on pairs. In the default `'gl'` convention, R multiplies equal-index basis pairs by q. A distinct pair is unchanged, with an extra swapped term of coefficient q − q⁻¹ when the first index is larger. In the `'sl'` convention set q = uⁿ and multiply the entire matrix by u⁻¹. R satisfies the Yang–Baxter equation. After applying the flip P, PR satisfies the braid relation and has Hecke roots q and −q⁻¹, both scaled by u⁻¹ in the sl convention. The [tests](tests/quantum.test.ts) check these identities on every basis triple for n = 2 and 3 and exhibit failure of the same Hecke relation for R alone.

## Bounds and verification

Dynkin labels have magnitude at most 10,000. Weyl words have at most 10,000 letters and orbits at most 50,000 weights. Full characters have limits of 10,000 distinct weights, 4,096 levels below the highest weight and four million root-string steps. Quantum dimensions allow a sum of 512 over the uncancelled quantum integer indices greater than one, counting repeats. The R-matrix accepts n from 2 to 32. Tableaux allow 4,096 cells. Matrices have size at most 32 and the basis has at most ten elements. Exceeded limits throw a `RangeError`.

The [unit tests](tests/lie.test.ts) check the adjoint representation in each family, dimensions under tensor products and restriction, and specialization at q = 1. The [independent reference tests](tests/lie-reference.test.ts) compare 11 examples across A–G with LiE 2.2.2+dfsg-6. Additional [quantum fixtures](tests/quantum-reference.test.ts) compare exact specializations with the conventions of three pinned quantum-topology definitions. See [reproduction instructions](tools/README.md) for the source versions and normalization. The latter comparisons use rational arithmetic and do not replay Lean proofs.
