### Changed

- **Bundle size ceilings are no longer enforced:** `check-bundle-budget.mjs` prints each measured file and bundle size. A size past a recorded ceiling does not fail Compile & Lint or the pre-push gate. Tree-shake, sentinel, and duplicate-install checks still fail.
