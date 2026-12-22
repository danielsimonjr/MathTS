/**
 * Combinatorics and discrete math parity suite part 2/2 (`#1664` / `FN-COMB-1-p2`):
 *
 * - Permutations (11): `permutationCyclesQ`, `permutationListQ`, `permutationList`,
 *   `permutationSupport`, `permutationLength`, `permutationMin`, `permutationMax`,
 *   `permutationOrder`, `permutationPower`, `permutationProduct`, `permutationReplace`
 * - Groups & sporadic/Tits simple groups (16): `permutationGroup`, `symmetricGroup`,
 *   `rightCosetRepresentative`, `mathieuGroupM11`, `mathieuGroupM12`, `mathieuGroupM22`,
 *   `mathieuGroupM23`, `mathieuGroupM24`, `mcLaughlinGroupMcL`, `suzukiGroupSuz`,
 *   `thompsonGroupTh`, `monsterGroupM`, `lyonsGroupLy`, `oNanGroupON`, `rudvalisGroupRu`,
 *   `titsGroupT`
 * - Sets, patterns & rewriting (11): `memberQ`, `noneMatch`, `notElement`, `subsetQ`,
 *   `symmetricDifference`, `uniqueElements`, `subsetCases`, `subsetCount`,
 *   `subsetPosition`, `subsetReplace`, `replaceList`
 * - Boolean logic, SAT & unateness (5): `majority`, `xnor`, `satisfiabilityCount`,
 *   `satisfiabilityInstances`, `unateQ`
 * - Turing machines & proof objects (2): `turingMachine`, `proofObject`
 *
 * @packageDocumentation
 */

export {
  permutationCyclesQ,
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
  type CombP2CyclesObject,
  type CombP2PermutationInput,
  type CombP2PointTree,
} from './p2-permutations.js';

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
  permutationGroup,
  rightCosetRepresentative,
  rudvalisGroupRu,
  suzukiGroupSuz,
  symmetricGroup,
  thompsonGroupTh,
  titsGroupT,
  type CombP2GroupInput,
  type CombP2PermutationGroupObject,
  type CombP2PermutationGroupOptions,
  type CombP2SporadicGroupObject,
} from './p2-groups.js';

export {
  memberQ,
  noneMatch,
  notElement,
  replaceList,
  subsetCases,
  subsetCount,
  subsetPosition,
  subsetQ,
  subsetReplace,
  symmetricDifference,
  uniqueElements,
  type CombP2ElementPattern,
  type CombP2LevelSpec,
  type CombP2MathDomain,
  type CombP2ReplaceRule,
  type CombP2SubsetOptions,
  type CombP2SubsetPattern,
  type CombP2SubsetReplaceOptions,
  type CombP2SubsetRule,
} from './p2-sets-patterns.js';

export {
  majority,
  satisfiabilityCount,
  satisfiabilityInstances,
  unateQ,
  xnor,
  type CombP2BooleanAstNode,
  type CombP2BooleanFormulaInput,
  type CombP2BooleanFunctionLike,
  type CombP2UnateOptions,
} from './p2-logic-sat.js';

export {
  proofObject,
  turingMachine,
  type CombP2ProofObject,
  type CombP2ProofObjectInput,
  type CombP2ProofProperty,
  type CombP2ProofStep,
  type CombP2TuringInit,
  type CombP2TuringOptions,
  type CombP2TuringRuleSpec,
  type CombP2TuringStep,
  type CombP2TuringTransition,
} from './p2-machines-proofs.js';
