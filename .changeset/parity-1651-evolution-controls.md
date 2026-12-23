---
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-functions': minor
---

Implement parity issue #1651: evolution controls of symbolic regression. Add mutation objects (`AbstractMutation`, `OperatorMutation`, `ConstantMutation`, `SimplifyMutation`, `OptimizeMutation`, `BacksolveMutation`, `builtInMutation`), plugins (`AbstractPlugin`, `AdaptiveParsimonyPlugin`, `SimulatedAnnealingPlugin`, `AdaptiveMutationWeightsPlugin`, `MutationBurstPlugin`), `evolution: 'regularized'`, mutation weights, and front and seed migration.
