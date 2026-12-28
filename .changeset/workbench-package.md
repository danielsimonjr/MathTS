---
'@danielsimonjr/mathts-workbench': patch
---

Publish MathTS Workbench as a desktop package with a Node API and the `mathts-workbench` launcher. Open YAML or MDZ workbooks, save a copy in either format and review MDZ source before approving each run. Electron remains optional for users of the Node API.

Depend directly on FourJS Core and UI so installing the desktop editor avoids the legacy MathTS worker pool and unused physics engines.
