### Added

- **Step, logical and three-argument operators of symbolic regression (#1646, 19 rows):** `ceil`, `floor`, `round`, `sign`, `relu`, `atanh_clip`, `max`, `min`, `mod`, `cond`, the comparisons, `logical_and`, `logical_or`, `clamp`, `fma` and `muladd` are operators of the scalar registry. The builder, the evaluators, gradients, fits, grammars (new field `nary`), mutations, dimension checks, LaTeX and source export know them. Values and partial derivatives are pinned to SymbolicRegression.jl 2.7.2. A fit whose parameter is under a step uses the derivative-free method by default.
