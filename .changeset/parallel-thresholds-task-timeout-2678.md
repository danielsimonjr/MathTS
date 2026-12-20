---
'@danielsimonjr/mathts-parallel': patch
'@danielsimonjr/mathts-workerpool': patch
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-geometry': patch
'@danielsimonjr/mathts-autograd': patch
---

ComputePool: parallelConv, distanceMatrix, parallelStatProd, mean, std, min and max read their own DEFAULT_THRESHOLD_BY_OP entries; DispatchOptions accepts a per-call taskTimeout that reaches every worker task; a timed-out worker is killed after 1,000 ms instead of after the idle timeout. Correct stale source comments in the Bessel kernels and DualTensor.mul (Closes #2678, Closes #2679).
