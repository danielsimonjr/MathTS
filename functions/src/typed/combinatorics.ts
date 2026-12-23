/**
 * Extended Combinatorics Functions
 *
 * Provides combinatorial number sequences and factorial variants:
 * - fibonacci: nth Fibonacci number (fast doubling, O(log n))
 * - lucas: nth Lucas number
 * - doubleFactorial: n!! = n * (n-2) * (n-4) * ...
 * - risingFactorial: Pochhammer symbol x^(n) = x(x+1)...(x+n-1)
 * - fallingFactorial: x_(n) = x(x-1)...(x-n+1)
 * - subfactorial: !n = number of derangements
 *
 * Uses mathTyped for type dispatch on numeric arguments.
 *
 * @packageDocumentation
 */

export {
  fibonacci,
  lucas,
  doubleFactorial,
  risingFactorial,
  fallingFactorial,
  subfactorial,
} from './discrete/sequences.js';
export {
  prime,
  nextPrime,
  primePi,
  primeFactors,
  divisors,
  eulerPhi,
  divisorSigma,
  carmichaelLambda,
  moebiusMu,
  jacobiSymbol,
  chineseRemainder,
} from './discrete/number-theory.js';
export { lucasL, partitions, harmonicNumber } from './discrete/additional-sequences.js';
export { integerDigits } from './discrete/digits.js';

// List predicates, order-preserving deduplication, ordering, exact zero, and combination table (#1663)
export {
  deleteDuplicates,
  deleteAdjacentDuplicates,
  ordering,
  possibleZeroQ,
  isZeroExact,
  allTrue,
  anyTrue,
  noneTrue,
  allMatch,
  anyMatch,
  containsAll,
  containsAny,
  containsExactly,
  containsNone,
  containsOnly,
  disjointQ,
  intersectingQ,
  duplicateFreeQ,
  freeQ,
  combinationTable,
  type PatternMatcher,
  type PossibleZeroOptions,
  type FreeQOptions,
} from '../combinatorics/predicates.js';

// Permutation representations, cycle decompositions, parity, and discrete distances (#1663)
export {
  cycles,
  permutationCycles,
  inversePermutation,
  permuteList,
  signature,
  findPermutation,
  hammingDistance,
  matchingDissimilarity,
  type CyclesObject,
  type PermutationInput,
} from '../combinatorics/permutations.js';

// Boolean algebra, logical connectives, normal forms, minimization, and piecewise expansion (#1663)
export {
  nand,
  nor,
  implies,
  equivalent,
  conjunction,
  disjunction,
  booleanVariables,
  booleanTable,
  booleanFunction,
  booleanMinterms,
  booleanMaxterms,
  booleanCountingFunction,
  booleanConsecutiveFunction,
  booleanConvert,
  booleanMinimize,
  satisfiableQ,
  tautologyQ,
  piecewiseExpand,
  type BooleanNormalForm,
  type BooleanExprNode,
  type BooleanFunctionObject,
  type BooleanExprInput,
  type BooleanTableOptions,
  type ComparisonAtom,
  type PiecewiseCondition,
  type PiecewiseExpr,
  type PiecewiseBranch,
  type PiecewiseNode,
  type ExpandedPiecewiseBranch,
  type PiecewiseExpandResult,
  type PiecewiseExpandOptions,
} from '../combinatorics/boolean-algebra.js';

// Combinatorial structures, Bell polynomials, cycle index, de Bruijn, trees, and group counts (#1663)
export {
  bellY,
  cycleIndexPolynomial,
  deBruijnSequence,
  groupings,
  karyTree,
  finiteAbelianGroupCount,
  finiteGroupCount,
  type CycleIndexTerm,
  type CycleIndexPolynomialResult,
  type KaryTreeResult,
  type GroupingNode,
  type GroupingsOptions,
} from '../combinatorics/counting-structures.js';

// Finite permutation groups and Schreier-Sims BSGS operations (#1663)
export {
  cyclicGroup,
  dihedralGroup,
  alternatingGroup,
  abelianGroup,
  groupGenerators,
  groupOrder,
  groupElements,
  groupElementQ,
  groupElementPosition,
  groupElementFromWord,
  groupElementToWord,
  groupOrbits,
  groupActionBase,
  groupStabilizer,
  groupSetwiseStabilizer,
  groupStabilizerChain,
  groupCentralizer,
  groupMultiplicationTable,
  type PermutationGroup,
  type GroupInput,
  type StabilizerChainLevel,
} from '../combinatorics/permutation-groups.js';

// Sporadic finite simple group descriptors (#1663)
export {
  babyMonsterGroupB,
  conwayGroupCo1,
  conwayGroupCo2,
  conwayGroupCo3,
  fischerGroupFi22,
  fischerGroupFi23,
  fischerGroupFi24Prime,
  haradaNortonGroupHN,
  heldGroupHe,
  higmanSimsGroupHS,
  jankoGroupJ1,
  jankoGroupJ2,
  jankoGroupJ3,
  jankoGroupJ4,
  type SporadicGroupObject,
} from '../combinatorics/sporadic-groups.js';

// Discrete algorithms: clustering trees, TSP, substitution systems, equational proving, Web Crypto keys (#1663)
export {
  clusteringTree,
  findShortestTour,
  substitutionSystem,
  axiomaticTheory,
  findEquationalProof,
  generateSymmetricKey,
  type ClusteringLinkage,
  type ClusteringMetric,
  type ClusteringTreeOptions,
  type ClusteringTreeNode,
  type ClusteringMerge,
  type ClusteringTreeResult,
  type ShortestTourOptions,
  type ShortestTourResult,
  type EquationalAxiom,
  type AxiomaticTheoryResult,
  type EquationalProofStep,
  type EquationalProofOptions,
  type EquationalProofResult,
  type SymmetricKeyCipher,
  type SymmetricKeySize,
  type SymmetricKeyOptions,
  type SymmetricKeyResult,
} from '../combinatorics/discrete-algorithms.js';

// Discrete math part 2: permutation tools, SAT counts, sets, Turing machines, proofs, groups (#1664)
export {
  permutationCyclesQ,
  permutationGroup,
  permutationLength,
  permutationList,
  permutationListQ,
  permutationMax,
  permutationMin,
  permutationOrder,
  permutationPower,
  permutationProduct,
  permutationReplace,
  permutationSupport,
  rightCosetRepresentative,
  symmetricGroup,
  type PointExpression,
} from '../combinatorics/permutation-tools.js';
export {
  majority,
  satisfiabilityCount,
  satisfiabilityInstances,
  unateQ,
} from '../combinatorics/boolean-satisfiability.js';
export { subsetQ, symmetricDifference, uniqueElements } from '../combinatorics/list-sets.js';
export {
  turingMachine,
  turingMachineRules,
  type TuringMachineInitial,
  type TuringMachineRule,
  type TuringMachineRuleNumber,
  type TuringMachineState,
  type TuringMachineTape,
} from '../combinatorics/turing-machine.js';
export {
  proofObject,
  type ProofGraph,
  type ProofObjectView,
} from '../combinatorics/proof-object.js';
export {
  lyonsGroupLy,
  mathieuGroupM11,
  mathieuGroupM12,
  mathieuGroupM22,
  mathieuGroupM23,
  mathieuGroupM24,
  mcLaughlinGroupMcL,
  monsterGroupM,
  oNanGroupON,
  rudvalisGroupRu,
  suzukiGroupSuz,
  thompsonGroupTh,
  titsGroupT,
} from '../combinatorics/mathieu-and-pariah-groups.js';
export type { SporadicGeneration } from '../combinatorics/sporadic-groups.js';
