### Changed

- **Inline `escapeLatex` and drop `escape-latex` runtime dependency (DR-1, Refs #1804):** replaced the `escape-latex` package import in `@danielsimonjr/mathts-expression` (`expression/src/node/serialization/latex.ts`) with a local implementation matching `escape-latex@1.2.0` (`preserveFormatting: true`), removed `expression/src/escape-latex.d.ts`, and removed `escape-latex` from `@danielsimonjr/mathts-functions` `dependencies`.
