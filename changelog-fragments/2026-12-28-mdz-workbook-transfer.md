### Added

- **MDZ workbook transfer (#3168)** adds an offline preview and lossless YAML recovery with `mtsw pack`, `mtsw export --format mdz`, `mtsw extract` and the corresponding byte APIs. Transfers check the workbook graph, archive, hashes and preview without running cells or overwriting a destination.
