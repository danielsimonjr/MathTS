### Fixed

- **Unit support in numeric routines and clear dimension errors (#1603):**
  - Added strip/re-attach Unit support to `linearInterp`, `cubicSpline` (and its returned interpolant), `romberg`, `quad`, `nintegrate`, `findRoot`, `curvefit`, and `norm`, converting inputs to the unit of the first element, returning quantities with the proper derived units (and plain numbers when dimensions cancel), and throwing clear `TypeError` / `DimensionError` messages on mixed Unit/number inputs, incompatible dimensions, valueless units, or inconsistent callback returns instead of string-concatenating (`"0 mNaN"`), returning silent `NaN`, or reporting `"infinite limits are not supported"`.
  - Added dimensionless-Unit checking to native `log` (and `log10`/`log2`/`log1p`) so `evaluate('log(5 m)')` throws `DimensionError: Unit in function log must be dimensionless` while preserving mathjs 15.3.0 parity messages in `@danielsimonjr/mathts-compat`.
