### Changed

- `functions`: `nelderMead`, `gradientDescent` and `levenbergMarquardt` now live in `native/numeric/` instead of `composite/`. `levenbergMarquardt` solves its damped normal equations with the pivoted elimination of `linsolve` (moved to `native/numeric/solve-pivoted.ts`) instead of the factory `inv`, so no native module imports the factory layer for it. Public exports are unchanged (#2682). One visible difference: an infinite entry of JᵀJ used to make the step NaN (through `inv`); the elimination now returns a finite step for such a matrix.
