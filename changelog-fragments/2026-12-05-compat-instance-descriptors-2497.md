### Fixed

- Matched pinned MathJS 15.3.0 own-property descriptors on configured `create(all)` instances and the default export before and after first access by exposing the 43 `is*` type-check predicates and core error/factory members as writable data properties and keeping factory-loaded members as permanent lazy accessors (#2497).
