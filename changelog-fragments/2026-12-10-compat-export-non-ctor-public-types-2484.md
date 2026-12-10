# Export 7 non-Ctor mathjs 15.3.0 public TypeScript types (Refs #2484, Refs #1855)

- Exported `FactoryDependencies`, `MathJsFactory`, `ObjectWrappingMap`, `ParseFunction`, `PartitionedMap`, `Simplify`, and `SimplifyContext` from `@danielsimonjr/mathts-compat`.
- Extended the packed-consumer type-scan guard (`compat/tests/public-type-scan-consumer.mts`) from 69 to 76 capitalized mathjs 15.3.0 public type names and added consumer-shaped tests in `compat/tests/wp2-consumer-type-names.test.ts`.
