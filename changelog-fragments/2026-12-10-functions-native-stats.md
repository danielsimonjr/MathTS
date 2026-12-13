### Changed

- Move 19 plain statistical modules (`stats/*`, `distribution-functions`, `hypothesis-extra`, `regression-extra`, `timeseries-extra`) into `functions/src/statistics/` and re-export them from `functions/src/statistics/index.ts`, lowering the `functions-layers` direct-export baseline by 19 (Refs #2682, Refs #1855).
