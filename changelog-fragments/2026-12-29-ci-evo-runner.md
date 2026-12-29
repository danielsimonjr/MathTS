### Changed

- **CI runners:** CI jobs that ran on `ubuntu-latest` now run on the runner named by the `CI_RUNNER` repository variable (the EVO-X2 self-hosted runners, label `evo-x2`), falling back to `ubuntu-latest` when the variable is unset. Pull requests from forks always use GitHub-hosted runners. Release and publish workflows are unchanged.
