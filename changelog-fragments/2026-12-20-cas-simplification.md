### Fixed

- `casSimplify` preserves signs in grouped expressions. Both `casSimplify` and `fullSimplify` preserve decimal literals. `collect` keeps symbolic coefficients (#1597).
- Polynomial coefficient helpers reject strings and nonnumeric entries. `combine` requires two string arguments (#1597).
- `zTransform` computes polynomial, geometric, sine and cosine transforms. Unsupported sequences raise a `RangeError` (#1597).
