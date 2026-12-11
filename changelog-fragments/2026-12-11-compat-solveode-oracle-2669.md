### Changed

- compat: measured `solveODE` against the native `solveODE` (#2669 part 1). Native step control, `maxIter` counting and method list differ by design, so the mathjs port stays; its header records the cause and `compat/tests/solveode-oracle-2669.test.ts` pins compat to mathjs 15.3.0 over 302 cases.
- compat: `solveODE` with a Unit time span now throws `Parameter x contains a unit with undefined value` like mathjs 15.3.0 instead of returning a result; the port now multiplies and divides with the mathjs linear-algebra scope rather than the native ops.
