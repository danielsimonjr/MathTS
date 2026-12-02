### Changed

- A test pins the NaN behavior of `logsumexp`: a scalar NaN throws a `TypeError`, and a NaN sample next to a finite sample gives NaN. A NaN with no finite sample is tracked in #2006.
