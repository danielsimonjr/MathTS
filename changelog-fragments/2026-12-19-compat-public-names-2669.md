### Changed

- Rename the five compat-owned public names to the `compat` scheme (#2669 Part 3, PR C of 3): `MathJSConfig` -> `CompatConfig`, `MathjsFraction` -> `CompatFractionValue`, `isMathjsFraction` -> `isCompatFractionValue`, `coreFractionToMathjs` -> `coreFractionToCompatFraction`, and `mathjsToCoreFraction` -> `compatFractionToCoreFraction`. Each old name stays exported as a `@deprecated` alias with the same type or function, and the export lock lists both names. mathjs's own public type names and the `mathjs` JSON type key are unchanged. No behavior change.
