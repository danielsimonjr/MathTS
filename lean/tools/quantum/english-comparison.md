# Comparing quantum statements with their English entries

This source-level comparison covers all 51 [audited candidates](candidates.json)
at [4934c65](https://github.com/formal-math-library/quantum-topology/tree/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf).
Each fully qualified name matched one statement entry in the upstream
`english/` CSVs and the same source path in the catalogue. See the
[licensing and audit notes](README.md) and [NOTICE](NOTICE). The upstream
English is AI-generated. It can suggest what needs explanation but cannot
establish the intended semantics or the validity of a theorem.

**These results measure a source fallback.** The original 51-row pass used no compiled declarations. The later R0338
check below uses the compiled proof module. The comparison script splits the leading
binder groups in the pinned signatures. It builds temporary display inputs
for the MathTS statement renderer, recognizing natural numbers and the
commutative ring instances in this sample. It marks other types and each
conclusion as unsupported source text. These inputs are never exported as
compiler fixtures. The upstream statement files intentionally admit the
claims. The fallback retains that unproved status. A full comparison of
compiler-produced trees still needs the isolated upstream builds.

## Compiled R0338 comparison

The [display record](r0338.json) from the
[isolated trial](https://github.com/danielsimonjr/MathTS/actions/runs/51984681007)
contains a structured proof declaration type. The three renderings report
the same 18 hypothesis IDs, including nested binders. The fallback counts
only two leading assumptions. Markdown expands to 27,314 characters and
still misses the English cue “biproduct”. It gives no short explanation of
how labels select summands or why their multiplicities are zero or one.
The English entry remains useful for those points. Do not infer the
meaning of an omitted implicit instance from the fallback.

## Findings

- All three formats preserved the order and IDs of 83 explicitly identified
  assumptions across 37 statements. There were also 174 parameter slots,
  including instances. The counts concern the header only. Eight declarations
  put all quantification in the conclusion. Result 1 is an example where zero
  leading assumptions gives no information about restrictions inside the claim.
- Every fallback displays a formula it cannot explain. Among the 51 conclusions,
  40 contain an existential quantifier, 34 a universal quantifier and 42 a
  conjunction. These counts overlap. In results 7 and 887, distinguishing
  dependent witnesses from a single shared witness changes how a reader
  understands the claim. Splitting conjunctions requires preserving scope.
- Sign, coefficient, variable and domain choices matter. In 482 the evaluation
  convention chooses a particular square root. In 485 the exponent can be
  negative. A generic division or exponent notation cannot convey these
  choices without the operand types and the surrounding hypotheses.
- The comparison found no basis for adding explanatory claims automatically.
  Prioritize scoped quantifiers, explicit changes of variables and named
  references to definitions. Keep the source link whenever the renderer
  encounters an unsupported term.

## Reproduce

Use Python 3.10+, Git with partial clone support, Node 22.18+ and a built
`lean/dist`. Run manually from the repository root. The script downloads
selected pinned text and CSV blobs into temporary storage. It runs no
upstream Lean or Lake code.

```sh
python3 -B lean/tools/quantum/compare_english.py
python3 -B lean/tools/quantum/compare_english.py --show 338
```

The first command checks every row. The second also displays one pair for
local inspection. When the strict R0338 extraction is available, add
`--proof /path/to/proof.json` to compare its actual compiler rendering
separately. The checker enforces the producer version, module, exact proof
name, status and hypothesis order across three formats.

## Reading the table

The authored observations below describe interpretation that a reader must
supply when viewing the fallback. They are editorial judgments, independent
of the automated checks, and have not had human mathematical review. The
automation checks the audit filter, catalogue, unique English joins, check
module references, source lines, binder counts and cues. Each cue is one
word in the English record absent as a standalone word in the fallback
Markdown. Absence of a word is a reproducible reading aid. It cannot
establish semantic equivalence.

Use the result number to find the source path under `statement_file` in
[the catalogue](https://github.com/formal-math-library/quantum-topology/blob/4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf/pinnacles/results.csv).
L marks the declaration line. CSV 12/482 means record 482 of `english/12.csv`,
counting the header as record one. Let/Assume counts individual parameter and
assumption binders, including implicit parameters. The assumption names in
the script were selected for this corpus. They do not generalize to other
Lean modules.

| Result | Declaration and line                                           | CSV     | Let/Assume | Cue             | What needs explanation                                                                                        |
| ------ | -------------------------------------------------------------- | ------- | ---------- | --------------- | ------------------------------------------------------------------------------------------------------------- |
| 1      | `Braid.BraidGroup.dehornoy_word_problem` L89                   | 00/2013 | 0/0        | unconstrained   | The list index restriction limits which words the sign decision must handle.                                  |
| 2      | `Braid.BraidGroup.sigma_trichotomy` L24                        | 00/2016 | 2/0        | ordering        | The three disjoint alternatives classify signs without defining a comparison between two braids.              |
| 3      | `Braid.BraidGroup.dehornoyLT_isStrictTotalOrder` L43           | 00/2012 | 1/0        | relations       | Only the final clause about the size of the family of orders needs at least three strands.                    |
| 7      | `Braid.BandMonoid.left_cancellation` L33                       | 00/2003 | 7/4        | interleavings   | The two interleavings complete the case split. The witness can depend on the case.                            |
| 8      | `Braid.word_problem_quadratic_time` L36                        | 01/119  | 0/0        | empty           | The machine cost includes a strand-count factor and assumes a nonempty word.                                  |
| 14     | `Braid.positiveBraidMonoid_embedding` L21                      | 01/109  | 1/1        | images          | For one strand the generator index set is empty. The embedding claim still applies.                           |
| 887    | `Braid.artinRepresentation_faithful` L98                       | 01/56   | 1/1        | image           | The separate subgroup witness need not coincide with the specified representation’s image.                    |
| 5      | `Braid.existsUnique_left_canonical_form` L22                   | 01/82   | 2/1        | pair            | Uniqueness concerns an integer and a whole list together. The bounds use the dual generators.                 |
| 6      | `Braid.exists_dualGarside_zpow_mul_band_word` L19              | 01/83   | 2/1        | power           | The exponent may be negative even though the remaining factor belongs to the positive band monoid.            |
| 12     | `Braid.existsUnique_greedy_normal_form` L26                    | 01/81   | 2/1        | empty           | An empty list is permitted. All the constraints jointly determine uniqueness.                                 |
| 13     | `Braid.positiveSubmonoid_lattice` L23                          | 01/111  | 1/1        | infinite        | Finiteness matters separately because the counting operation assigns zero to infinite sets.                   |
| 60     | `Braid.exists_isClosure` L20                                   | 01/85   | 2/0        | components      | The index on the link counts components. The existential strand count plays a different role.                 |
| 61     | `Braid.equivalent_closures_iff_markovEquiv` L25                | 01/80   | 8/4        | equality        | The component-count equality transports one link before comparing the closures.                               |
| 62     | `Braid.exists_isBlackboardClosure` L19                         | 01/84   | 2/0        | parameter       | The framed input calls for a blackboard closure. The component parameter is distinct from the braid index.    |
| 801    | `Braid.seifertCircles_of_isClosedBraidDiagram` L28             | 01/112  | 0/0        | winds           | The geometric winding condition precedes a separate existence bound for the Seifert circle count.             |
| 613    | `Burau.reducedBurau_injective_of_le_three` L26                 | 01/292  | 1/2        | strands         | Both endpoints are included in the one-to-three strand injectivity range.                                     |
| 614    | `Burau.exists_ne_one_reducedBurau_eq_one_of_nine_le` L35       | 01/288  | 1/1        | identity        | At nine strands and above a nonidentity braid can act like the identity.                                      |
| 615    | `Burau.exists_ne_one_reducedBurau_eq_one_of_six_le` L44        | 01/289  | 1/1        | identity        | The six-strand bound strengthens the previous witness range and leaves four strands undecided.                |
| 616    | `Burau.exists_ne_one_rowReducedBurau_five_eq_one` L55          | 01/290  | 0/0        | row             | The five-strand witness uses the row convention. Switching conventions needs justification.                   |
| 172    | `Diagram.reidemeister_theorem` L40                             | 03/1088 | 0/0        | same            | One set of allowed moves works uniformly across the second equivalence.                                       |
| 173    | `Diagram.PlaneDiagram.framed_reidemeister` L32                 | 03/1063 | 2/0        | isotopy         | The single-curl obstruction adds a restriction beyond the framed move equivalence.                            |
| 40     | `LinkPoly.jones_eq_tuttePolynomial_stateGraph` L33             | 08/950  | 2/2        | variable        | An overall sign and monomial shift accompany the two substitutions into the graph polynomial.                 |
| 185    | `LinkPoly.unnormalizedJones_eq_of_isDiagramOf` L47             | 08/975  | 0/0        | fourth          | The skein relation and unknot value occur alongside invariance and normalization.                             |
| 186    | `LinkPoly.jones_skein_characterization` L48                    | 08/954  | 0/0        | components      | The characterization indexes links by one more than the natural parameter, excluding the empty link.          |
| 188    | `GaussDiagramB.jones_eq_sum_states` L31                        | 05/683  | 5/3        | subtraction     | At zero circles the natural exponent remains zero after subtracting one.                                      |
| 189    | `LinkPoly.eval₂_jones_mul_eq_unnormalizedJones` L73            | 08/940  | 7/4        | substitute      | Substitution by the negative variable happens before multiplication by the normalization factor.              |
| 479    | `LinkPoly.eval_jones_I` L35                                    | 08/936  | 4/2        | representative  | The parity class selects a sign using the representative 0 or 1. The absent-witness case gives zero.          |
| 480    | `LinkPoly.eval_jones_neg_one_of_knot` L47                      | 08/937  | 4/2        | subgroup        | The knot case compares a finite torsion subgroup with a modulus in the cover calculation.                     |
| 481    | `LinkPoly.norm_eval_jones_neg_one` L77                         | 08/961  | 5/2        | zero            | The link case separates finite homology order from vanishing in the infinite case.                            |
| 482    | `LinkPoly.eval_jones_one_and_cubeRoot` L32                     | 08/938  | 4/2        | chosen          | The selected square root is part of the second evaluation convention.                                         |
| 484    | `LinkPoly.norm_eval_jones_neg_one_eq_determinant` L42          | 08/962  | 5/3        | absolute        | The determinant gives one common magnitude for both polynomial evaluations.                                   |
| 485    | `LinkPoly.deriv_jones_one` L50                                 | 08/934  | 4/2        | negative        | The linking-number factor uses a signed exponent. The one-component derivative is stated separately.          |
| 486    | `LinkPoly.eval_jones_sixthRoot` L106                           | 08/939  | 4/2        | depend          | The sign witness can vary with the cover. The exponent uses homology over the field of three elements.        |
| 602    | `Diagram.PD.breadth_jones_le_numCrossings_sub_turaevGenus` L72 | 03/984  | 2/1        | breadths        | The genus bound requires connectedness. Agreement of spans alone does not establish polynomial equality.      |
| 603    | `Diagram.PD.breadth_jones_of_isAdequate` L101                  | 03/985  | 2/1        | twice           | Adequacy turns the upper bound into an equality after accounting for the factor of two in the span.           |
| 187    | `TangleB.PD.normalizedBracket_eq_of_isotopic` L37              | 12/309  | 9/5        | generated       | The relation closes elementary isotopies under equivalence before comparing oriented presentations.           |
| 600    | `Diagram.PD.unitCircleBracket_eq_bollobasRiordan` L45          | 03/1028 | 1/1        | fraction        | The ribbon-graph comparison takes place in a fraction field and ranges over the colourings.                   |
| 353    | `Alexander.conwayNormalized_eq_det_seifertMatrix` L41          | 00/131  | 4/2        | determinant     | The transpose contributes with inverse variable weight. This formula fixes a particular normalization.        |
| 355    | `Alexander.associated_charpoly_deckTransformation` L60         | 00/129  | 5/2        | equality        | Passing to associated polynomials permits a unit factor. The homology calculation uses rational coefficients. |
| 356    | `Alexander.existsUnique_conwayPolynomial` L36                  | 00/133  | 0/0        | skein           | The ambient sphere and smooth links matter. The defining predicate hides the normalization conditions.        |
| 357    | `Alexander.elementaryIdeal_one_matrix_knotGroup` L44           | 00/132  | 2/1        | principal       | Changing presentations preserves the ideal. Its generators retain a signed monomial ambiguity.                |
| 1043   | `Alexander.invert_alexanderPolynomial_and_eval_one` L39        | 00/139  | 2/1        | vectors         | The presentation acts on columns. Reciprocal symmetry allows a unit while evaluation at one gives a sign.     |
| 327    | `KhovanovB.gradedEulerChar_eq_jones` L47                       | 07/1044 | 4/0        | outer           | Evaluation at minus one acts on the outer grading. The zero-component case has a separate value.              |
| 328    | `KhovanovB.exists_reidemeisterOne_decomposition` L69           | 07/1035 | 5/3        | class           | The representative map on cycles carries a shift in the second grading.                                       |
| 329    | `KhovanovB.homology_reidemeisterII` L66                        | 07/1049 | 15/15      | smoothing       | The map on classes depends on a particular smoothing order and a degree-dependent sign.                       |
| 330    | `KhovanovB.homology_reidemeisterIII` L104                      | 07/1050 | 7/1        | correspondence  | The construction compares selected subcomplexes and requires compatibility with the differentials.            |
| 332    | `TemperleyLiebB.jonesWenzl_absorbing` L22                      | 12/468  | 4/1        | scalar          | The augmentation describes multiplication on both sides. Nonidentity basis diagrams annihilate the projector. |
| 335    | `TemperleyLiebB.existsUnique_isJonesWenzlIdempotent` L53       | 12/463  | 2/2        | complex         | The cosine parameter passes from real to complex scalars before asserting uniqueness below the cutoff.        |
| 338    | `TemperleyLiebB.su2_level_k_fusion_rules` L39                  | 12/482  | 2/2        | biproduct       | Admissible labels index the direct summands. The final dimension test records multiplicity zero or one.       |
| 565    | `TensorCat.verlinde_formula` L73                               | 12/1246 | 14/2       | representatives | Normalization uses a square root of the category dimension. The third label is dualized in the sum.           |
| 566    | `TensorCat.verlinde_formula_premodular` L41                    | 12/1247 | 14/1       | inverse         | The diagonalization and spectrum clauses require modularity beyond the opening premodular assumptions.        |
