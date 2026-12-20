### Changed

- Removed the last 97 forced casts in `compat/tests` and ratcheted `tools/test/cast-budget.json` to zero for every package (Closes #2691). Deliberate calls outside the declared overloads go through the `runtimeFunction`, `requireMembers` and `runtimeRecord` test helpers, decimal `d`/`e`/`s` fields are read through a checked `decimalInternals` view, and the `@ts-expect-error` negative type assertions in the consumer fixtures became `MustBeFalse` type assertions or separate negative fixtures that `negative-type-fixtures-2691.test.ts` compiles and checks line by line.
