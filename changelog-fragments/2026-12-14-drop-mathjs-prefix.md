### Changed

- Drop the `mathjs-` prefix from 66 compat file names in `compat/src`, `compat/tests` and `compat/scripts` (for example `compat/src/dispatch/mathjs-kernel.ts` is now `compat/src/dispatch/kernel.ts`, and `compat/scripts/oracle/run-mathjs-unit-oracle.mjs` is now `compat/scripts/oracle/run-unit-oracle.mjs`). No file moves to another folder. Only import specifiers, relative paths, the CI commands and path text change, including the generator name in the headers of the generated files; no exported name changes and nothing behaves differently (#2757 PR #22).
