### Changed

- compat: measured native `distance` against mathjs 15.3.0 and pinned the result in `compat/tests/distance-oracle-2669.test.ts`; the compat `distance` port stays because native differs by design (scaled sum of squares, `hypot` rule, `identifier` label) (#2669).
