### Changed

- compat: measured `solveODE` against the native `solveODE` (#2669 part 1). Native step control, `maxIter` counting and method list differ by design, so the mathjs port stays; its header records the cause and `compat/tests/solveode-oracle-2669.test.ts` pins compat to mathjs 15.3.0 over 302 cases.
