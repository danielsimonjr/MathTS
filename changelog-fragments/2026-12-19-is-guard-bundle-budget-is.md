### Changed

- Kept the factory-substrate type guards out of the shared core chunk that `internal` loads, so the `core/dist/internal.js` bundle stays within its budget after the guard consolidation (#2757 PR #74).
