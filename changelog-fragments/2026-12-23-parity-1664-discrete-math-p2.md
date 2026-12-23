### Added

- **Combinatorics and discrete math, part 2 (#1664):** permutation tools (`permutationCyclesQ`, `permutationListQ`, `permutationLength`, `permutationList`, `permutationMax`, `permutationMin`, `permutationOrder`, `permutationPower`, `permutationProduct`, `permutationReplace`, `permutationSupport`), groups (`permutationGroup`, `symmetricGroup`, `rightCosetRepresentative`, `mathieuGroupM11`, `mathieuGroupM12`, `mathieuGroupM22`, `mathieuGroupM23`, `mathieuGroupM24`, `mcLaughlinGroupMcL`, `suzukiGroupSuz`, `rudvalisGroupRu`, `titsGroupT`, `lyonsGroupLy`, `monsterGroupM`, `oNanGroupON`, `thompsonGroupTh`), Boolean functions (`xnor`, `majority`, `satisfiabilityCount`, `satisfiabilityInstances`, `unateQ`), patterns (`blank`, `blankSequence`, `blankNullSequence`, `memberQ`, `noneMatch`, `notElement`, `replaceList`, `subsetCases`, `subsetCount`, `subsetPosition`, `subsetReplace`), sets (`subsetQ`, `symmetricDifference`, `uniqueElements`), `turingMachine` and `proofObject`.

### Fixed

- The sporadic group objects gave the smallest ordinary character degree as `minimalBrauerDegree` for 14 groups, and wrong conjugacy classes for the standard generators of Co3 (#1664).
