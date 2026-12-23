### Changed

- **Workflow rules:** the mathjs oracle workflow names its actions by commit SHA and reads step outputs from the environment, and its issue text no longer ends its own template literal, so the drift issue can open. The Architecture docs job installs `repo-tools` with `--ignore-scripts`, Dependabot proposes an action release once it is a week old, and `tools/test/workflow-policy.test.mjs` holds these rules for every file under `.github`.
