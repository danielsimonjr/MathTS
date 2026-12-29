---
'@danielsimonjr/mathts-workbook': minor
'@danielsimonjr/mathts-workbench': minor
---

New version 1 workbooks default to MDZ. Use an explicit `.mtsw` path or set `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw` before startup to keep creating YAML. Existing files retain their format and version 2 requires YAML. Review archive source before granting execution permission.

Reject malformed YAML before opening a partial workbook. Improve keyboard focus, screen reader feedback, chart data access and backend diagnostics. Export the visible dependency graph as SVG from the Graph tab. Preserve source files during export and add stable Jupyter 4.5 cell IDs.
