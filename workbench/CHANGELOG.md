# @danielsimonjr/mathts-workbench

## 0.5.0

### Minor Changes

- ab49169: Open the editable starter workbook on the MathTS site, install the web app for offline use, or download the Electron app for Windows x64, macOS on Apple silicon or Intel, and Linux x64. The browser edition shares the notebook and source editor with the desktop app and adds a compact layout for phones.

## 0.4.0

### Minor Changes

- c021cc1: Switch between a typeset notebook and a FourJS source editor. Find cells, follow dependencies and jump to problems in Navigator. Use MathTS completions, hover help, search, replacement and workbook commands without leaving the active cell.

## 0.3.0

### Minor Changes

- aff7285: New version 1 workbooks default to MDZ. Use an explicit `.mtsw` path or set `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw` before startup to keep creating YAML. Existing files retain their format and version 2 requires YAML. Review archive source before granting execution permission.
  
  Reject malformed YAML before opening a partial workbook. Improve keyboard focus, screen reader feedback, chart data access and backend diagnostics. Export the visible dependency graph as SVG from the Graph tab. Preserve source files during export and add stable Jupyter 4.5 cell IDs.

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [aff7285]
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-workbook@0.10.0
  - @danielsimonjr/mathts-core@0.33.4
  - @danielsimonjr/mathts-expression@0.16.2
  - @danielsimonjr/mathts-functions@0.94.3

## 0.2.0

### Minor Changes

- Add version 2.0 YAML workbooks with tensor, import and export cells. Workbench adds cached scientific rendering, scene builders, additional export formats and execution controls. Existing version 1.0 workbooks and MDZ archives retain their original format.

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-workbook@0.9.0

## 0.1.1

### Patch Changes

- 46e7910: Publish MathTS Workbench as a desktop package with a Node API and the `mathts-workbench` launcher. Open YAML or MDZ workbooks, save a copy in either format and review MDZ source before approving each run. Electron remains optional for users of the Node API.
  
  Depend directly on FourJS Core and UI so installing the desktop editor avoids the legacy MathTS worker pool and unused physics engines.
- Updated dependencies [7743e03]
- Updated dependencies [700c8f0]
- Updated dependencies [382ed92]
- Updated dependencies [3dac977]
  - @danielsimonjr/mathts-workbook@0.8.0
  - @danielsimonjr/mathts-core@0.33.3
  - @danielsimonjr/mathts-functions@0.94.2
