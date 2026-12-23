### Fixed

- **Expression namespace:** a default `evaluate`, `compileExpr`, `parser` and `worksheet` resolve math values and synchronous, stateless functions only. The internal `factory_*` names, objects that group functions (`math`, `scipyConstants`, `$UnitSystem`, the `typed*` groups) and functions that change process-wide settings (`setUnitSystem`, `setExchangeRates`, `seedProbabilityRng`, the pool functions, ...) are undefined names in an expression; call them from the host. An asynchronous function throws a `TypeError` in the call. `{ unsafe: true }` is unchanged.
