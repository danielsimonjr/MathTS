### Changed

- **Shared numerical helpers (#2757)** now live in `functions/src/shared/`. Arithmetic uses core’s bigint GCD and owns the extended GCD implementation, removing its dependency on `functions/src/typed/`. Public exports are unchanged.
