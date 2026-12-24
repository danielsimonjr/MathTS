### Fixed

- **`Interval` contains the true result when an endpoint overflows (#3025)**: `[1e308, 1e308]` added to itself gave
  `[Infinity, Infinity]`, which contains no real number. The finite side is now at most `Number.MAX_VALUE`.
  `[0, 1] * [0, Infinity]` no longer throws, and `mid()` no longer overflows.
- **`CenteredInterval.fromInterval` rounds the radius up (#3025)**: the centered form of `[-1e-20, 1]` did not contain
  `-1e-20`. A centered operation that overflows throws a `RangeError`, because one side has no bound.
