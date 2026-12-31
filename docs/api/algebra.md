# @danielsimonjr/mathts-algebra API Reference

Import from `@danielsimonjr/mathts-algebra`. Coefficients are exact. For rationals, use `Fraction` from `@danielsimonjr/mathts-core`.

```ts
import { laurent, divideLaurentExact, formatLaurent } from '@danielsimonjr/mathts-algebra';

const f = laurent(
  ['x'],
  [
    [[1], 1n],
    [[-1], -1n],
  ]
);
const g = laurent(
  ['x'],
  [
    [[0], 1n],
    [[-1], -1n],
  ]
);
formatLaurent(divideLaurentExact(f, g, 'Z')); // 'x + 1'
```

| Operation                                 | Contract                                                                                                                                                                                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `laurent(variables, terms)`               | Each LaurentTerm is an exponent vector and a bigint or Fraction. The result is a LaurentPolynomial with like powers merged, zeros dropped and terms in descending lexicographic order. Use distinct ASCII identifiers and safe integer powers.  |
| `addLaurent(a,b)`, `subtractLaurent(a,b)` | Variable names and order must match throughout the binary operations.                                                                                                                                                                           |
| `multiplyLaurent(a,b)`                    | Sparse convolution. Throws above one million input pairs or on exponent overflow.                                                                                                                                                               |
| `divideLaurentExact(a,b,ring)`            | Long division with lower bounds from the lowest power of each variable. Throws for zero divisor, nonzero remainder or more than 10,000 quotient terms. Default `'Q'` permits rational coefficients. `'Z'` requires integer inputs and quotient. |
| `evaluateLaurent(a,values)`               | Substitute bigint or Fraction values in variable order. Returns a Fraction. Throws for zero raised to a negative power or absolute exponents above 100,000.                                                                                     |
| `formatLaurent(a)`                        | Print explicit products, rational coefficients and signed powers.                                                                                                                                                                               |
| `quantumInteger(n)`                       | Sum q to the powers n−1, n−3, …, 1−n. The empty sum gives zero.                                                                                                                                                                                 |
| `quantumFactorial(n)`                     | Product of the symmetric integers through n, starting at one. At n = 2 this gives q + q⁻¹. The functions package's QFactorial uses the combinatorial convention 1 + q.                                                                          |
| `quantumBinomial(n,k)`                    | Symmetric factorial ratio, zero for k > n.                                                                                                                                                                                                      |

Quantum indices range from 0 to 32 to bound intermediate products. Evaluate the polynomial directly at q = 1.
The tests use [SageMath 10.6 Laurent polynomial examples](https://github.com/sagemath/sage/blob/10.6/src/sage/rings/polynomial/laurent_polynomial.pyx)
and [quantum group examples](https://github.com/sagemath/sage/blob/10.6/src/sage/algebras/quantum_groups/q_numbers.py).
Reverse ascending display order when comparing coefficients.

## Young tableaux

Use English notation. A shape is a nonincreasing list of positive row lengths, starting with the top row. The empty partition is `[]`. A tableau is an array of rows. Positive integer entries increase weakly across each row and strictly down each column.

```ts node
import {
  hookLengths,
  standardTableauCount,
  rsk,
  inverseRsk,
  schurPolynomial,
  formatLaurent,
} from '@danielsimonjr/mathts-algebra';

hookLengths([2, 1]); // [[3, 1], [1]]
standardTableauCount([2, 1]); // 2n
const { insertion, recording } = rsk([3, 1, 2]);
inverseRsk(insertion, recording).bottom; // [3, 1, 2]
formatLaurent(schurPolynomial([2, 1], ['x', 'y'])); // 'x^2*y + x*y^2'
```

| Operation                                | Result                                                                                                                                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hookLengths(shape)`                     | Each cell counts itself, the cells to the right and the cells below.                                                                                                                                |
| `standardTableauCount(shape)`            | Exact bigint from the hook-length formula.                                                                                                                                                          |
| `standardTableaux(shape)`                | All fillings using each integer from one through the size once.                                                                                                                                     |
| `semistandardTableaux(shape,m)`          | All semistandard fillings with entries from 1 to m.                                                                                                                                                 |
| `rsk(word)`, `rsk(top,bottom)`           | Insertion and recording tableaux by ordinary row insertion. A word uses positions 1 through n as the top row. For a biword, the pairs (top[i], bottom[i]) must be sorted lexicographically.         |
| `inverseRsk(insertion,recording)`        | Recover the top and bottom rows from two semistandard tableaux of equal shape. Read the bottom row to recover a word.                                                                               |
| `kostkaNumber(shape,weight)`             | Exact number of semistandard tableaux with weight[i] copies of i+1. A weight of different total size contributes zero.                                                                              |
| `schurPolynomial(shape,variables)`       | Exact Schur polynomial in the given nonempty alphabet. Its coefficients are Kostka numbers.                                                                                                         |
| `littlewoodRichardson(left,right,outer)` | Coefficient of the outer Schur function in the product of the left and right Schur functions. Counts skew tableaux with a lattice reading word, reading each row from right to left, top row first. |

Hook computations and RSK accept up to 4,096 cells or letters. Enumerating fillings, including the counting algorithms for Kostka and Littlewood–Richardson coefficients and Schur expansion, accepts at most 32 cells per partition and 32 letters in the alphabet. Searches throw beyond 100,000 visited states. Explicit tableau lists throw above 10,000 results. Use the hook-length formula when only the number of standard tableaux is needed.

## Finite orders

`finitePoset(size, relations)` builds the strict transitive closure on the labels 0 through size−1, including isolated elements. Each input pair gives a smaller element followed by a larger one. Repeated and transitive comparisons are harmless. The constructor rejects cycles, self-comparisons and sizes outside 0 through 128.

```ts node
import { finitePoset } from '@danielsimonjr/mathts-algebra';

const p = finitePoset(4, [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [0, 3],
]);
p.covers; // [[0, 1], [0, 2], [1, 3], [2, 3]]
p.ranks; // [0, 1, 1, 2]
p.moebius(0, 3); // 1n
p.meet(1, 2); // 0
p.join(1, 2); // 3
p.linearExtensions(); // [[0, 1, 2, 3], [0, 2, 1, 3]]
```

- `covers` lists the directed edges of the Hasse diagram. `leq(a,b)` includes equality.
- `ranks` increases by one across each cover, with minimum zero in each connected component. Inconsistent equations give `null`.
- `moebius(a,b)` returns the interval Möbius function as a bigint and returns zero outside the order.
- `meet(a,b)` and `join(a,b)` return the greatest lower bound and least upper bound, respectively. Each returns `null` when the bound does not exist.
- `linearExtensions(limit)` enumerates all compatible permutations in lexicographic order. A limit from 1 to 10,000 is allowed, defaulting to 10,000. The search throws when another result would exceed the limit.

### Test references

The unit tests pin the SageMath 10.6 examples for
[hooks](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/partition.py#L3582-L3591),
[fixed-weight tableaux](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/tableau.py#L6991-L6998),
[RSK](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/rsk.py#L530-L531),
[Schur functions](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/sf/schur.py#L127-L129)
and [posets](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/posets/posets.py#L4184-L4191).
Integration tests compare sums of tableau counts with [OEIS A000085](https://oeis.org/A000085) and sums of their squares with factorials through size ten.

## Cyclotomic numbers

`new CyclotomicNumber(n, coefficients)` evaluates the ascending coefficients at
ζₙ = exp(2πi/n). Use bigint or core Fraction coefficients. The order n ranges
from 1 to 128. `CyclotomicNumber.root(n,k)` returns ζₙᵏ, with k defaulting to 1.

```ts node
import { CyclotomicNumber } from '@danielsimonjr/mathts-algebra';

const u = CyclotomicNumber.root(3);
u.conjugate().equals(u.mul(u)); // true
u.add(1n).inverse().equals(u.mul(-1n)); // true
u.embed(12).equals(CyclotomicNumber.root(12, 4)); // true
```

- `add`, `sub`, `mul`, `div` and `equals` take a rational scalar or another element with the same order. For different orders, first use `embed(m)` with a common multiple m.
- `rational()` returns a Fraction for rational values and null otherwise. `galois(k)` substitutes ζₙᵏ for ζₙ when k is coprime to n. `conjugate()` uses k = −1. The inverse uses the product of nonidentity conjugates divided by the rational norm.
- Coordinates have length n. For each maximal prime power pᵉ dividing n, the last pᵉ⁻¹ residues modulo pᵉ are eliminated using the zero sum of powers spaced n/p apart. Each such orbit has exactly one eliminated index. These substitutions preserve every other prime-power residue. The remaining φ(n) powers span the field and therefore form a basis.

### Relationship to the existing number fields

The [embedded field](../../functions/src/cas/number-fields/embedded-field.ts) performs exact quotient arithmetic and maintains a numerical place with fixed-point refinement. Its arithmetic helpers and the coefficient generator in [Cyclotomic](../../functions/src/cas/polynomial-algebra/polynomial-terms.ts) are internal. Public Cyclotomic returns expression text or a numeric evaluation. [ToNumberField](../../functions/src/cas/number-fields/number-field-forms.ts) converts roots and expressions into coordinates in a common field of degree up to 64. [algebraicNumber](../../functions/src/numbertheory/parity-1662/algebraic-number.ts) reduces a polynomial in a specified generator.

The algebra package needs a distinguished primitive root, embeddings between orders and exact Galois actions on character values. Its prime-power coordinates avoid root isolation and numeric embeddings. The integration tests evaluate the existing CAS cyclotomic polynomials at the new roots through order 32 and compare rational coordinates in Q(i) with ToNumberField. Existing CAS APIs remain in place.

## Integer modules

`integerModuleMap(A, sourceRank?)` treats the m-by-n integer matrix A as a map from ℤⁿ to ℤᵐ. Pass safe integers or bigints. Each dimension is at most 128. An explicit sourceRank supplies n when A has no rows and must agree with all supplied rows.

- `rank` counts the nonzero Smith entries. `kernelBasis` lists the columns of V following the nonzero pivots from U·A·V = S.
- `imageBasis` lists the nonzero Hermite rows of the transpose. This retains the whole image lattice, including nonunit factors.
- `cokernel` gives `freeRank` and the positive `torsion` factors greater than one, in divisibility order. For example, the diagonal matrix with entries 2 and 3 has a cyclic cokernel of order 6.

## Presented groups

A presentation has a `generators` count from 0 to 16 and a `relators` array of words equated to the identity. A word lists signed one-based generator indices. Each list of relators or subgroup generators permits 128 words and 4,096 letters in total.

```ts node
import { toddCoxeter, abelianization, lowIndexSubgroups } from '@danielsimonjr/mathts-algebra';

const s3 = {
  generators: 2,
  relators: [
    [1, 1],
    [2, 2, 2],
    [1, 2, 1, 2],
  ],
};
toddCoxeter(s3).index; // 6
toddCoxeter(s3, [[1]]).index; // 3
abelianization(s3); // {freeRank: 0, torsion: [2n]}
lowIndexSubgroups(s3, 6).map((h) => h.index); // [1, 2, 3, 3, 3, 6]
```

| Operation                                         | Result and limits                                                                                                                                                                                                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `freeReduce(word)`                                | Cancel adjacent inverse pairs.                                                                                                                                                                                                                              |
| `abelianization(group)`                           | The integer cokernel of the matrix of exponent sums, with one column per relation.                                                                                                                                                                          |
| `toddCoxeter(group, subgroup = [], limit = 256)`  | Right coset table, index and representative words. The subgroup is specified by generators. The allocation limit includes cosets later merged and can be set from 1 to 1,024. An additional budget allows two million transition probes. Exhaustion throws. |
| `presentedWordIdentity(group, word, limit = 256)` | Returns true after reduction to the empty word. Otherwise checks a completed regular action. Returns `'unknown'` if enumeration exhausts its budget. The general word problem is undecidable.                                                               |
| `lowIndexSubgroups(group, maxIndex)`              | All subgroups of index through maxIndex (1 to 8), including distinct conjugates, each with a coset action and Schreier generators. Throws beyond 100,000 search states, two million transition probes or 10,000 results.                                    |

Coset zero is the subgroup itself. A row of `table` lists destinations under generators 1, −1, 2, −2 and so on. Read letters from left to right. `representatives[i]` takes row zero to row i. Low-index enumeration assigns new labels in first-discovery order to avoid duplicates.

## Character tables

`characterTable(table)` accepts a multiplication table indexed from zero, with identity zero.
The result contains the group `exponent`, the conjugacy `classes` in order of their smallest element and the irreducible `characters` as rows of CyclotomicNumber values. The order of equal-degree rows is unspecified. Check a cyclic group of order two with `characterTable([[0, 1], [1, 0]])`.

The solver checks the group axioms. It searches the scalar actions of conjugacy class sums on irreducible representations. Each group element of order m contributes a trace equal to a sum of m-th roots of unity. Class multiplication relations determine other scalar values and reject inconsistent choices. The weighted squared norm fixes the degree. The solver throws for groups larger than 24 elements or after 100,000 class relation probes. Tests verify both row and column orthogonality.

### Reproducing the group fixtures

The unit fixtures use GAP 4.14.0. Match columns by class size and element order. Each conjugacy class of subgroups contributes its normalizer index to the count of rooted actions.

```gap
F := FreeGroup("s","t");; s := F.1;; t := F.2;;
G := F/[s^2,t^3,(s*t)^2];;
[Size(G), Index(G,Subgroup(G,[G.1])), AbelianInvariants(G)];
List(LowIndexSubgroupsFpGroup(G,6),h->[Index(G,h),Index(G,Normalizer(G,h))]);
for A in [SymmetricGroup(3), AlternatingGroup(4), SymmetricGroup(4), QuaternionGroup(8)] do
  Print(List(ConjugacyClasses(A), c->[Order(Representative(c)), Size(c)]));
  Print(List(Irr(A), ValuesOfClassFunction));
od;
[ E(12)^2 + E(12)^(-2), (1-E(5))^(-1) ];
```

## Temperley–Lieb and Hecke algebras

Both algebras use the same symmetric quantum integer convention as quantumInteger.
A word lists adjacent generators from left to right, with indices 1 through n−1.
The empty word is the identity. Each expansion has a strand count and a sparse
list of terms pairing `basis` with a Laurent `coefficient` in q.

```ts node
import {
  formatLaurent,
  hecke,
  jonesWenzl,
  multiplyTemperleyLieb,
  ocneanuTrace,
  temperleyLieb,
} from '@danielsimonjr/mathts-algebra';

const f = jonesWenzl(3);
multiplyTemperleyLieb(f, temperleyLieb(3, [1])).terms; // []
formatLaurent(ocneanuTrace(hecke(3, [1, 2]))); // 'z^2'
```

### Planar diagrams

`temperleyLiebBasis(n)` returns noncrossing pairings. Number the top from zero
through n−1 and the bottom from n through 2n−1, both left to right. Entry i gives
the partner of endpoint i. `temperleyLieb(n,word)` evaluates the cup-cap generators.
`multiplyTemperleyLieb(a,b)` stacks a above b. Each closed interior component
contributes δ = q + q⁻¹. Thus eᵢ² = δ eᵢ and eᵢ eᵢ₊₁ eᵢ = eᵢ.

Each term represents its coefficient divided by the expansion's common
`denominator`. `jonesWenzl(n)` computes the idempotent fₙ with identity
coefficient 1 using Wenzl's recurrence fₙ = fₙ₋₁ − ([n−1]/[n]) fₙ₋₁ eₙ₋₁ fₙ₋₁,
where fₙ₋₁ has an extra through strand. The stored denominator is [n]!.
These are formal rational functions. Specialization at a zero of that denominator requires a separate limit.

### Permutation basis

`heckeBasis(n)` lists permutations of 1 through n in one-line notation.
`hecke(n,word)` evaluates the signed generators of the type A Hecke algebra,
with negative letters acting by inverses. The quadratic relation is
(Tᵢ − q)(Tᵢ + q⁻¹) = 0. `multiplyHecke(a,b)` uses adjacent transpositions
acting on positions on the right.

`ocneanuTrace(h)` returns an exact polynomial in q, q⁻¹ and z. The trace
is cyclic, has value one on the identity, agrees under inclusion of a through
strand and sends x Tₙ₋₁ to z times the trace of x for x on n−1 strands.
Negative stabilization consequently multiplies the trace by z − q + q⁻¹.

### Bounds and fixtures

Words allow 128 letters. Diagram bases allow 0 to 7 strands, projectors 0 to 5,
and Hecke bases 0 to 6. A diagram product throws above 10,000 pairs. Hecke
calculations throw after 50,000 basis transitions. These limits bound the
Catalan and factorial growth. Tests compare the
[SageMath 10.6 planar basis](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/diagram_algebras.py#L1648-L1655)
and [diagram products](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/diagram_algebras.py#L4175-L4182)
with x = δ. The [Hecke multiplication rule](https://github.com/sagemath/sage/blob/10.6/src/sage/algebras/iwahori_hecke_algebra.py#L172-L192)
uses parameters q and −q⁻¹ here.

The [GAP 4.14.0 fixtures](../../algebra/tests/reference.test.ts) compare Smith invariants and symmetric quantum numbers at five exact specializations, including q = ±1. Root-of-unity tests close each Jones–Wenzl projector below the first vanishing quantum integer. See the [reproduction guide](../../tools/reference-data/README.md) for pins and conventions.
