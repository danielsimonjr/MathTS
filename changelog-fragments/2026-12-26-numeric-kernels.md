### Fixed

- The scaled norm now checks the exact overflow threshold when the estimate reaches the largest finite double. Pairwise reductions keep their block split positive at and above 2³¹ elements (#3037).

### Added

- The optional Lean workspace models stable reductions and interval operations, and checks recorded integer decompositions and equational rewrites (#3032, #3033, #3037, #3038).
- Exact rational lemmas cover 50 simplifier patterns. Optional checks also replay rational inequalities and verify endpoint signs (#3031, #3034).
