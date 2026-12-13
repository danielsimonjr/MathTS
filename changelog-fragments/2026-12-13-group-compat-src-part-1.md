### Changed

- Group 96 `compat/src` root files by concern into `factories/`, `instance/`, `types/`, `errors/`, `dispatch/`, `bignumber/`, `complex/`, `fraction/`, `help/` and `serialization/`, and delete the unreferenced `compat/src/symbolic-typed-errors.ts`. Only import specifiers and path strings change; the compat generators write to the new paths, and public exports and behavior stay unchanged (#2757 PR #15).
