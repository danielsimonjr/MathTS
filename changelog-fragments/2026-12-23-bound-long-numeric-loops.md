### Changed

- **FFT length helpers:** `nextFastLen` and `prevFastLen` accept a target up to `1e12`. A larger integer throws a `RangeError` instead of searching 11-smooth candidates for a long time.
- **Erlang B and C:** an integer server count above `1e7`, or a count that is not a safe integer, uses the incomplete-gamma continuation. Ordinary server counts keep the stepwise recurrence.
- **Scaled Bessel functions:** the upward K recurrence refuses an order above `1e8`. The Hankel expansion still runs when the argument is large enough.
- **Sparse matrix exponential:** a non-finite entry throws before the scaling-and-squaring solve.
