# @danielsimonjr/mathts-workbench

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
