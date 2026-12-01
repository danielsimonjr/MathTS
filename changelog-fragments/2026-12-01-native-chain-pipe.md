### Added

- A native chain can call any imported function with `pipe(fn, ...args)`. For example, `chain([2, 4, 8]).pipe(ptp).done()` returns 6 (#1866).
