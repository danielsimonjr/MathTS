### Fixed

- compat: allow `evaluate(expr, scope, options)` with a third options object; preserve wired `evaluate` after `import`; fix factory-assignment return shape; guard `2e` parse rewrite outside strings and mathjs `LOG2E`/`LOG10E` constants; restore proxied `Complex` constructor and `sqrt(-1)` under `predictable: true` (#1786).
