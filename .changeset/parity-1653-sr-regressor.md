---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': minor
---

Add `SeededRng` state serialization (`getState`, `serialize`, `restore`, `createSeededRngFromState`), analytical variable gradients (`compileScalarVariableGradient`, `evalDiffTreeArray`), checkpointed `searchScalars` resume (`SearchCheckpoint`, `resumeFrom`), `SymbolicRegressor` / `MultitargetSymbolicRegressor`, browser-safe loggers and tracing (`AbstractLoggerSpec`, `StructuredLoggerSpec`, `TensorBoardLoggerSpec`), operator extension and graph-mutation helpers, and JS/SymPy/JAX/PyTorch/TF.js/ONNX/CSV exports (#1653).
