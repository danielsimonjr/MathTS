### Changed

- **Workbook creation (#3168)** now suggests MDZ for new version 1 documents. Use an explicit `.mtsw` filename or set `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw` to retain YAML creation. Existing files and version 2 YAML workbooks keep their formats.
- **Workbench** rejects truncated YAML, restores keyboard focus after dialogs, reports the active execution backend and announces results after a run. Graph SVG exports match the displayed diagram. Static HTML includes accessible chart data and test verdicts.
- **Workbook exports (#3185)** protect the source against accidental replacement. Jupyter notebooks retain valid cell IDs and assign unique IDs to anonymous or duplicate cells.
