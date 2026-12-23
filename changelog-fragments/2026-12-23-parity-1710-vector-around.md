### Added

- **Correlated uncertainties and time constants (#1710):** `VectorAround` (and `isVectorAround`) holds values with a covariance or correlation matrix, and `AroundReplace` propagates it to first order. `scipyConstants` has `year` (365 days) and `Julian_year` (365.25 days). They stay inside `scipyConstants`, because a function `year` would hide the unit `year` in expressions.
