# MathTS Workbench Optimization Log

Repeatable performance wins verified on `agy/workbench-opt-loop` (Node.js v26, warm/cold medians across repeated runs).

| Date       | Operation                                               | Before      | After     | Speedup | Commit / Notes                                                                                                                                                                                                         |
| ---------- | ------------------------------------------------------- | ----------- | --------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-28 | Cold `preview-worker` first `preview(png)`              | 2,257.93 ms | 889.31 ms | 2.54x   | Pending — switch `preview-worker.mts` from `@danielsimonjr/mathts-functions` (`parse`, ~1.78s cold load) to `@danielsimonjr/mathts-expression` (`parse` + `mathMLDocument`, ~82ms cold load, bit-identical MathML AST) |
| 2026-12-28 | Cold `scieng-worker` first `renderDependencyGraph(svg)` | 2,087.33 ms | 256.87 ms | 8.12x   | Pending — lazy-import `@danielsimonjr/mathts-expression` in `scieng-worker.mts` only for `kind === 'equation'`, eliminating eager `@danielsimonjr/mathts-functions` load on DOT/chemistry/CAD workers                  |
