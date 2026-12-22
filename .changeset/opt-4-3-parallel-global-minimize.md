---
'@danielsimonjr/mathts-parallel': minor
'@danielsimonjr/mathts-functions': minor
---

Add caller-opt-in multi-start Nelder-Mead worker fan-out (`ComputePool.multiStartMinimizeFanOut`, `multiStartNelderMeadChunk`, and `parallelGlobalMinimize` with `{ workerCount }`) while keeping synchronous `globalMinimize` unchanged (`#1803` Wave 4.3).
