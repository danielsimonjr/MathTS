### Fixed

- **The chi-square `sample()` test uses a fixed random stream (#1592)**: it compared the mean of
  100,000 `Math.random` draws with a 4-sigma bound, so a correct sampler could fail the run.
