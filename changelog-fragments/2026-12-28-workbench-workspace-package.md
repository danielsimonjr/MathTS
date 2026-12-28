### Changed

- Moved the MathTS Workbench from `tools/workbench` to the root workspace package `@danielsimonjr/mathts-workbench` in `workbench/`.
- The dependency graph now follows Workbench’s `.mts` modules and worker entry points. Installed-package tests exercise the document worker by saving and reopening an MDZ workbook.
