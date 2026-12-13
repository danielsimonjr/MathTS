### Changed

- **Shared factory infrastructure (#2757)** now lives in `core/src/factory-substrate/`. Functions imports the loader, configuration view, matrix algorithms and numeric helpers through `@danielsimonjr/mathts-core/factory-substrate`. Core’s root exports are unchanged.
